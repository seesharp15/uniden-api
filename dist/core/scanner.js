import { parseDisplay } from "./display.js";
import { ArgumentError, CommandTimeout, ProtocolError } from "./errors.js";
import { ScanContext } from "./scan-state.js";
import { readSnapshot } from "./snapshot.js";
import { xmlChild } from "./xml.js";
/** Builds the connection's classifier from the command records: effect and deny list per command. */
export function classifierFrom(commands) {
    const order = ["read-only", "reversible", "setting", "destructive", "hazardous"];
    const table = new Map();
    for (const c of commands) {
        let worst = 0;
        for (const f of c.forms)
            worst = Math.max(worst, order.indexOf(f.effect));
        table.set(c.name, { effect: order[worst] ?? "read-only", denied: c.denylist === true });
    }
    return (command, parameters) => {
        const entry = table.get(command);
        if (!entry)
            return undefined;
        // A command whose get form is read-only but whose set form changes a setting: the arguments decide.
        const record = commands.find((c) => c.name === command);
        const form = record?.forms.find((f) => (f.fields.length === 0) === (parameters.length === 0)) ?? record?.forms[0];
        return { effect: form?.effect ?? entry.effect, denied: entry.denied };
    };
}
export function integer(value, min, max, name, command = "") {
    const n = typeof value === "number" ? value : typeof value === "string" && /^-?\d+$/.test(value) ? Number(value) : NaN;
    if (!Number.isInteger(n) || n < min || n > max)
        throw new ArgumentError(command || name, `${name} must be an integer from ${min} to ${max}`, String(value));
    return n;
}
const SERVICE_IDS = [...Array.from({ length: 37 }, (_, i) => `PST${i + 1}`), ...Array.from({ length: 10 }, (_, i) => `CST${i + 1}`)];
export class Scanner {
    connection;
    data;
    modelHint;
    context;
    statusTimeout;
    /** The newest ScannerInfo the radio pushed (PSI), kept as it arrives. */
    pushed = null;
    /** The push interval asked for, in ms; 0 when no push is wanted. */
    pushInterval = 0;
    pushArmedAt = 0;
    constructor(connection, data, options = {}) {
        this.connection = connection;
        this.data = data;
        this.modelHint = options.model ?? null;
        this.context = new ScanContext(data.scanRules);
        this.statusTimeout = options.statusTimeout ?? 5000;
        connection.addFrameListener((frame) => {
            if (frame.xml?.tag !== "ScannerInfo")
                return;
            try {
                this.pushed = readSnapshot(frame, data.sentinels);
            }
            catch {
                /* not a reading */
            }
        });
    }
    // Raw access -------------------------------------------------------------------------------
    /** Sends any command and returns its reply unchanged. Nothing is retried. */
    async command(name, parameters = [], options = {}) {
        this.followRawPush(name, parameters);
        const reply = await this.connection.request(name, parameters, options);
        if (!reply)
            throw new ProtocolError(`${name}: no reply was expected`);
        return reply;
    }
    /** As `command`, for commands that answer nothing (KAL, PSI, PWF). */
    async fire(name, parameters = []) {
        await this.connection.request(name, parameters, { response: false });
    }
    /** Inside a transaction: writes directly without queueing behind other requests. */
    async send(name, parameters = [], options = {}) {
        const reply = await this.connection.send(name, parameters, options);
        if (!reply)
            throw new ProtocolError(`${name}: no reply was expected`);
        return reply;
    }
    transaction(work) {
        return this.connection.transaction(work);
    }
    // Identity ----------------------------------------------------------------------------------
    async model() {
        const reply = await this.send("MDL");
        const [model] = reply.fields;
        if (reply.fields.length !== 1 || !model)
            throw new ProtocolError("expected one MDL field", reply.fields.join(","));
        this.modelHint = model;
        return model;
    }
    async firmware() {
        const reply = await this.send("VER");
        const [version] = reply.fields;
        if (reply.fields.length !== 1 || !version)
            throw new ProtocolError("expected one VER field", reply.fields.join(","));
        return version;
    }
    async identity() {
        return this.transaction(async () => ({ model: await this.model(), firmware: await this.firmware() }));
    }
    // State and display -------------------------------------------------------------------------
    /** One GSI reading. A busy radio must not stall callers: the read is capped by `statusTimeout`. */
    async snapshot() {
        const timeout = Math.min(this.connection.timeout, this.statusTimeout);
        return readSnapshot(await this.command("GSI", [], { timeout }), this.data.sentinels);
    }
    /**
     * Has the radio push a ScannerInfo every `intervalMs` (PSI), or stops it with 0. Measured on an SDS100
     * (2026-10-05): PSI,0 stops; PSI,n pushes every n ms, down to PSI,1; a second field is accepted and does
     * nothing. The push stops by itself after about 3 minutes (sdsctl), so `reading` arms it again.
     */
    async push(intervalMs) {
        const ms = integer(intervalMs, 0, 60000, "interval", "PSI");
        await this.fire("PSI", [ms]);
        this.pushInterval = ms;
        this.pushArmedAt = Date.now();
        if (ms === 0)
            this.pushed = null;
    }
    /** A raw PSI (a console, say) decides the push from then on: after PSI,0 it is not armed again. */
    followRawPush(name, parameters) {
        if (name !== "PSI")
            return;
        const ms = Number(parameters[0]);
        this.pushInterval = ms > 0 ? ms : 0;
        this.pushArmedAt = Date.now();
    }
    /** The push interval asked for, in ms; 0 when none. */
    get pushing() {
        return this.pushInterval;
    }
    /** The newest pushed reading if one arrived within `maxAge` ms (three intervals, at least a second), else null. */
    pushedSnapshot(maxAge = Math.max(1000, 3 * this.pushInterval)) {
        return this.pushInterval && this.pushed && Date.now() - this.pushed.at <= maxAge ? this.pushed : null;
    }
    /**
     * The current reading: the newest push while it is fresh, otherwise one GSI read. A push that has gone
     * quiet (the radio's 3-minute stop, a reboot) is armed again, at most every 3 seconds.
     */
    async reading() {
        const pushed = this.pushedSnapshot();
        if (pushed)
            return pushed;
        if (this.pushInterval && Date.now() - this.pushArmedAt > 3000)
            await this.push(this.pushInterval).catch(() => undefined);
        return this.snapshot();
    }
    /** As `snapshot`, inside a transaction the caller holds. */
    async snapshotNow() {
        const timeout = Math.min(this.connection.timeout, this.statusTimeout);
        return readSnapshot(await this.send("GSI", [], { timeout }), this.data.sentinels);
    }
    /** The folded scan state: one GSI read, or none when a snapshot is given. Names are carried across readings. */
    async state(snapshot) {
        return this.context.read(snapshot ?? (await this.snapshot()));
    }
    /** Folds a snapshot already read, keeping the carried names up to date. */
    fold(snapshot) {
        return this.context.read(snapshot);
    }
    async display(options = {}) {
        const tailNames = options.waterfall ? this.data.enums.gstTail : this.data.enums.stsTail;
        return parseDisplay(await this.command(options.waterfall ? "GST" : "STS"), tailNames ? { tailNames } : {});
    }
    // Levels --------------------------------------------------------------------------------------
    async levelRange(kind) {
        const model = this.modelHint ?? (await this.model());
        const record = this.data.models.find((m) => m.id === model || m.mdl.includes(model));
        const range = kind === "VOL" ? record?.ranges?.volume : record?.ranges?.squelch;
        if (range)
            return range;
        // Documented ranges (RC2 p.12-13) until the model records carry them.
        // by family, so the variants (SDS100E, USDS100, SDS200E, SDS150GBT) are known too
        if (/SDS200/i.test(model))
            return kind === "VOL" ? [0, 29] : [0, 19];
        if (/SDS1[05]0/i.test(model))
            return [0, 15];
        // BCD436HP/BCD536HP: VOL and SQL as the SDS100's, 0-15 (the owner, 2026-10-06; VOL,3 answered VOL,OK on
        // 1.28.15), though X36 V1.05 lists no such command
        if (/BCD[45]36HP/i.test(model))
            return [0, 15];
        throw new ArgumentError(kind, `the ${kind} range of model ${model} is not known; send it raw with command()`);
    }
    async level(kind) {
        const reply = await this.command(kind);
        const [value] = reply.fields;
        if (reply.fields.length !== 1 || !value || !/^\d+$/.test(value))
            throw new ProtocolError(`expected a numeric ${kind} level`, reply.fields.join(","));
        return Number(value);
    }
    async setLevel(kind, value) {
        return this.transaction(async () => {
            const [min, max] = await this.levelRange(kind);
            return this.send(kind, [integer(value, min, max, kind === "VOL" ? "volume" : "squelch", kind)]);
        });
    }
    // Keys and modes ------------------------------------------------------------------------------
    async press(key, mode = "P") {
        if (key.length !== 1)
            throw new ArgumentError("KEY", "a key is one wire character", key);
        if (!this.data.enums.keys.some((k) => k.code === key))
            throw new ArgumentError("KEY", `unknown key code ${JSON.stringify(key)}`, key);
        if (!this.data.enums.keyModes.some((m) => m.value === mode))
            throw new ArgumentError("KEY", `unknown key mode ${JSON.stringify(mode)}`, mode);
        return this.command("KEY", [key, mode]);
    }
    /** Quick-search hold at a frequency in MHz (sent in units of 100 Hz). */
    async tune(mhz) {
        const hz = Math.round(Number(mhz) * 1e6);
        if (!Number.isFinite(hz) || hz <= 0 || hz % 100 !== 0)
            throw new ArgumentError("QSH", "a frequency is a positive number of MHz with at most four decimals", String(mhz));
        return this.command("QSH", [String(hz / 100)]);
    }
    async jump(mode, index = "") {
        const entry = this.data.enums.jpmModes.find((m) => m.value === mode);
        if (!entry)
            throw new ArgumentError("JPM", `unknown mode ${JSON.stringify(mode)}`, mode);
        let value = index;
        if (mode === "SCN_MODE" && index === "")
            value = 4294967295;
        if (mode === "WX_MODE" && !["NORMAL", "A_ONLY", "SAME_1", "SAME_2", "SAME_3", "SAME_4", "SAME_5", "ALL_FIPS"].includes(String(index))) {
            throw new ArgumentError("JPM", "weather needs a documented index such as NORMAL", String(index));
        }
        if (entry.needsIndex && value === "")
            throw new ArgumentError("JPM", `${mode} needs a folder or session name`);
        return this.command("JPM", [mode, value]);
    }
    /** Scanning from the top. */
    async scan() {
        return this.jump("SCN_MODE");
    }
    async jumpTag(favorites, system, channel) {
        return this.command("JNT", [integer(favorites, 0, 99, "favorites tag", "JNT"), integer(system, 0, 99, "system tag", "JNT"), integer(channel, 0, 999, "channel tag", "JNT")]);
    }
    // Targets: hold, move, avoid -----------------------------------------------------------------
    /** The three positional fields a command takes for a target, validated against the matrix. */
    targetFields(target, command) {
        const allowed = command === "AVD" ? this.data.enums.avoidTargets : command === "HLD" ? this.data.enums.holdTargets : this.data.enums.navTargets;
        if (!allowed.includes(target.kind))
            throw new ArgumentError(command, `${command} is not documented for ${target.kind}`, target.kind);
        const usable = (v) => v !== undefined && v !== "";
        if (["STGID", "SWS_FREQ", "CS_FREQ", "ATGID"].includes(target.kind) && !usable(target.parent))
            throw new ArgumentError(command, `${target.kind} needs a parent index`);
        const noIndex = target.kind === "CC" || (target.kind === "IREC_FILE" && (command === "NXT" || command === "PRV"));
        if (!noIndex && !usable(target.index))
            throw new ArgumentError(command, "the target needs an index, TGID or frequency");
        const index = noIndex ? "" : String(target.index);
        const parent = target.kind === "DEPT" && command === "AVD" ? "" : String(target.parent ?? "");
        return [target.kind, index, parent];
    }
    /** Refuses a handle whose generation has passed. Runs inside a transaction. */
    async checkCounter(target) {
        if (target.databaseCounter === undefined || target.databaseCounter === null)
            return;
        const counter = (await this.snapshotNow()).databaseCounter;
        if (counter === null || counter !== target.databaseCounter)
            throw new ArgumentError("GLT", "the radio's database changed (DB_Counter); refresh the lists before using this handle");
    }
    async hold(target) {
        return this.transaction(async () => {
            await this.checkCounter(target);
            return this.send("HLD", this.targetFields(target, "HLD"));
        });
    }
    async move(target, direction = "next", count = 1) {
        const command = direction === "next" ? "NXT" : "PRV";
        return this.transaction(async () => {
            await this.checkCounter(target);
            return this.send(command, [...this.targetFields(target, command), integer(count, 1, 8, "count", command)]);
        });
    }
    async avoid(target, status = 2) {
        if (!this.data.enums.avoidStatus.some((s) => s.value === status))
            throw new ArgumentError("AVD", "status is 1 permanent, 2 temporary or 3 stop avoiding", String(status));
        return this.transaction(async () => {
            await this.checkCounter(target);
            return this.send("AVD", [...this.targetFields(target, "AVD"), status]);
        });
    }
    // Lists -----------------------------------------------------------------------------------------
    async listItems(kind, parent) {
        const entry = this.data.enums.listKinds.find((k) => k.kind === kind);
        if (!entry)
            throw new ArgumentError("GLT", `unknown list kind ${JSON.stringify(kind)}; send it raw with command()`, kind);
        const hasParent = parent !== undefined && parent !== null && parent !== "";
        if (entry.parent && !hasParent)
            throw new ArgumentError("GLT", `${kind} needs a parent ${entry.parent} index`);
        if (!entry.parent && hasParent)
            throw new ArgumentError("GLT", `${kind} takes no parent`);
        const reply = await this.command("GLT", hasParent ? [kind, String(parent)] : [kind]);
        if (reply.xml?.tag !== "GLT")
            throw new ProtocolError("expected a GLT document", reply.fields.join(","));
        return reply.xml.children;
    }
    // Quick keys ------------------------------------------------------------------------------------
    quickScope(scope) {
        const { favorites = null, system = null } = scope;
        if (favorites === null) {
            if (system !== null)
                throw new ArgumentError("SQK", "a system scope needs a favorites quick key");
            return ["FQK", []];
        }
        const f = integer(favorites, 0, 99, "favorites quick key", "SQK");
        if (system === null)
            return ["SQK", [f]];
        return ["DQK", [f, integer(system, 0, 99, "system quick key", "DQK")]];
    }
    /** 100 states: 0 absent, 1 off, 2 on. The replies may echo the scope before the states. */
    async getQuickKeys(scope = {}) {
        const [command, prefix] = this.quickScope(scope);
        const reply = await this.command(command, prefix);
        const expected = { FQK: [100], SQK: [100, 101, 102], DQK: [100, 102] };
        if (!(expected[command] ?? []).includes(reply.fields.length))
            throw new ProtocolError(`${command}: expected 100 states with an optional scope prefix, got ${reply.fields.length} fields`);
        const states = reply.fields.slice(-100).map(Number);
        if (states.some((s) => ![0, 1, 2].includes(s)))
            throw new ProtocolError(`${command}: a state was not 0, 1 or 2`);
        return states;
    }
    async setQuickKeys(states, scope = {}) {
        if (states.length !== 100 || states.some((s) => ![0, 1, 2].includes(s)))
            throw new ArgumentError("FQK", "exactly 100 states of 0 (unchanged), 1 (off) or 2 (on)");
        const [command, prefix] = this.quickScope(scope);
        return this.command(command, [...prefix, ...states]);
    }
    /** One quick key; the other 99 positions are sent as 0, unchanged. */
    async setQuickKey(key, enabled, scope = {}) {
        const states = new Array(100).fill(0);
        states[integer(key, 0, 99, "quick key", "FQK")] = enabled ? 2 : 1;
        return this.setQuickKeys(states, scope);
    }
    // Service types ----------------------------------------------------------------------------------
    serviceIds() {
        return [...SERVICE_IDS];
    }
    parseServices(reply) {
        if (reply.fields.length !== 47 || reply.fields.some((x) => x !== "0" && x !== "1"))
            throw new ProtocolError("expected 47 service flags of 0 or 1", reply.fields.join(","));
        return Object.fromEntries(SERVICE_IDS.map((id, i) => [id, reply.fields[i] === "1"]));
    }
    async getServices() {
        return this.parseServices(await this.command("SVC"));
    }
    async setServices(flags) {
        if (flags.length !== 47)
            throw new ArgumentError("SVC", "exactly 47 flags: 37 preset then 10 custom");
        return this.command("SVC", flags.map((f) => (f ? 1 : 0)));
    }
    /** Changes one slot by id (`PST3`) or exact name, preserving the others. */
    async setService(service, enabled) {
        let id = service;
        if (!SERVICE_IDS.includes(id)) {
            const at = this.data.enums.serviceTypes.findIndex((s) => s.name === service);
            if (at < 0)
                throw new ArgumentError("SVC", `unknown service ${JSON.stringify(service)}`, service);
            id = SERVICE_IDS[at];
        }
        return this.transaction(async () => {
            const flags = this.parseServices(await this.send("SVC"));
            flags[id] = enabled;
            return this.send("SVC", SERVICE_IDS.map((k) => (flags[k] ? 1 : 0)));
        });
    }
    // Clock, location, recording, charge -----------------------------------------------------------
    async getClock() {
        const reply = await this.command("DTM");
        const f = reply.fields;
        if (f.length !== 8 || (f[7] !== "0" && f[7] !== "1"))
            throw new ProtocolError("expected DTM: DST flag, six calendar fields and the RTC status", f.join(","));
        const nums = f.slice(1, 7).map(Number);
        if (nums.some((n) => !Number.isInteger(n)))
            throw new ProtocolError("DTM calendar fields are not numbers", f.join(","));
        const [year, month, day, hour, minute, second] = nums;
        return { year, month, day, hour, minute, second, daylightSaving: f[0] ?? "", rtcOk: f[7] === "1", frame: reply };
    }
    async setClock(value, daylightSaving) {
        const pad = (n, w) => String(n).padStart(w, "0");
        integer(value.year, 2000, 2099, "year", "DTM");
        integer(value.month, 1, 12, "month", "DTM");
        integer(value.day, 1, 31, "day", "DTM");
        integer(value.hour, 0, 23, "hour", "DTM");
        integer(value.minute, 0, 59, "minute", "DTM");
        integer(value.second, 0, 59, "second", "DTM");
        return this.command("DTM", [String(daylightSaving), pad(value.year, 4), pad(value.month, 2), pad(value.day, 2), pad(value.hour, 2), pad(value.minute, 2), pad(value.second, 2)]);
    }
    async getLocation() {
        const reply = await this.command("LCR");
        const [latitude, longitude, range] = reply.fields;
        if (reply.fields.length !== 3 || latitude === undefined || longitude === undefined || range === undefined)
            throw new ProtocolError("expected LCR: latitude, longitude and range", reply.fields.join(","));
        for (const v of [latitude, longitude, range])
            if (!Number.isFinite(Number(v)))
                throw new ProtocolError("LCR fields are not numbers", reply.fields.join(","));
        return { latitude, longitude, range, frame: reply };
    }
    /** Degrees, and the range in the radio's own units (miles on the owner's radio; the unit is not documented). */
    async setLocation(latitude, longitude, range) {
        const lat = Number(latitude);
        const lon = Number(longitude);
        const r = Number(range);
        if (!Number.isFinite(lat) || lat < -90 || lat > 90)
            throw new ArgumentError("LCR", "latitude is -90 to 90", String(latitude));
        if (!Number.isFinite(lon) || lon < -180 || lon > 180)
            throw new ArgumentError("LCR", "longitude is -180 to 180", String(longitude));
        if (!Number.isFinite(r) || r < 0)
            throw new ArgumentError("LCR", "range is not negative", String(range));
        return this.command("LCR", [String(latitude), String(longitude), String(range)]);
    }
    async isRecording() {
        const reply = await this.command("URC");
        const [v] = reply.fields;
        if (reply.fields.length !== 1 || (v !== "0" && v !== "1"))
            throw new ProtocolError("expected URC 0 or 1", reply.fields.join(","));
        return v === "1";
    }
    async record(enabled = true) {
        return this.command("URC", [enabled ? 1 : 0]);
    }
    async chargeStatus() {
        const reply = await this.command("GCS");
        const m = /^CST=(\d+),VOLT=(\d+)mV:(\d+)%,CURR=\s*([+-]?\d+)mA,TEMP=\s*([+-]?[\d.]+)C$/.exec(reply.fields.join(","));
        if (!m)
            throw new ProtocolError("unrecognised GCS reply; read it raw with command()", reply.fields.join(","));
        return { status: Number(m[1]), millivolts: Number(m[2]), percent: Number(m[3]), milliamps: Number(m[4]), celsius: Number(m[5]), frame: reply };
    }
    async keepAlive() {
        return this.fire("KAL");
    }
    /** Powers the radio off (a denied command: pass allowDenied) and closes the connection. */
    async powerOff(options = {}) {
        const reply = await this.command("POF", [], { allowDenied: options.allowDenied ?? false });
        await this.connection.close();
        return reply;
    }
    // Menus --------------------------------------------------------------------------------------------
    async openMenu(menu = "TOP", index = "") {
        const entry = this.data.enums.mnuIds.find((m) => m.value === menu);
        if (!entry)
            throw new ArgumentError("MNU", `unknown menu id ${JSON.stringify(menu)}`, menu);
        if (entry.needsIndex && index === "")
            throw new ArgumentError("MNU", `${menu} needs an index`);
        return this.command("MNU", [menu, index]);
    }
    /**
     * The level the radio shows, every page joined: MSI returns at most 20 items per call with a
     * Footer EOT="0" when more exist, and each call returns the next page, wrapping after the last.
     * Returns null when the radio does not answer and `onTimeout` is `abandon` (a list is loading).
     */
    menu(options = {}) {
        return this.transaction(() => this.menuNow(options));
    }
    /** As `menu`, inside a transaction the caller holds. */
    async menuNow(options = {}) {
        const pages = new Map();
        let end = null;
        for (let i = 0; i < 64; i++) {
            let reply;
            try {
                reply = await this.connection.send("MSI", [], { onTimeout: options.onTimeout ?? "fail", ...(options.timeout ? { timeout: options.timeout } : {}) });
            }
            catch (e) {
                if (e instanceof CommandTimeout && options.onTimeout === "abandon")
                    return null;
                throw e;
            }
            if (!reply)
                return null;
            const page = reply.xml;
            if (page?.tag !== "MSI")
                throw new ProtocolError("expected an MSI document", reply.fields.join(","));
            const footer = xmlChild(page, "Footer");
            const items = page.children.filter((c) => c.tag === "MenuItem");
            if (!footer || !items.length)
                return page;
            const number = Number(footer.attributes.No ?? "1") || 1;
            pages.set(number, page);
            if (footer.attributes.EOT !== "0")
                end = number;
            if (end !== null && Array.from({ length: end }, (_, k) => k + 1).every((n) => pages.has(n)))
                break;
        }
        if (!pages.size)
            throw new ProtocolError("the menu level did not end after 64 pages");
        const numbers = [...pages.keys()].sort((a, b) => a - b);
        if (numbers.length === 1)
            return pages.get(numbers[0]) ?? null;
        const first = pages.get(numbers[0]);
        const others = first.children.filter((c) => c.tag !== "MenuItem" && c.tag !== "Footer");
        const items = numbers.flatMap((n) => pages.get(n).children.filter((c) => c.tag === "MenuItem"));
        const lastFooter = xmlChild(pages.get(numbers[numbers.length - 1]), "Footer");
        return { ...first, attributes: { ...first.attributes }, children: lastFooter ? [...others, ...items, lastFooter] : [...others, ...items] };
    }
    /** MSV: chooses the item with that index, takes a value, or enters text (commas become tabs). */
    async setMenuValue(value, options = {}) {
        const text = String(value).replaceAll(",", "\t");
        const request = {};
        if (options.timeout)
            request.timeout = options.timeout;
        if (options.onTimeout)
            request.onTimeout = options.onTimeout;
        return this.command("MSV", [options.reserved ?? "", text], request);
    }
    /** MSB: up one level, or out of the menu with Uniden's spelling RETURN_PREVOUS_MODE. */
    async menuBack(options = {}) {
        const request = {};
        if (options.timeout)
            request.timeout = options.timeout;
        if (options.onTimeout)
            request.onTimeout = options.onTimeout;
        return this.command("MSB", [options.reserved ?? "", options.exitMenu ? "RETURN_PREVOUS_MODE" : ""], request);
    }
    // Analysis, push and waterfall ---------------------------------------------------------------------
    checkAnalysis(mode, parameters) {
        const entry = this.data.enums.analysisModes.find((m) => m.value === mode);
        if (!entry)
            throw new ArgumentError("AST", `unknown analysis mode ${JSON.stringify(mode)}`, mode);
        if (parameters.length !== entry.parameters.length)
            throw new ArgumentError("AST", `${mode} takes ${entry.parameters.length} parameter(s): ${entry.parameters.join(", ")}`);
        const v = this.data.enums.analysisValues;
        return entry.parameters.map((name, i) => {
            const value = parameters[i];
            switch (name) {
                case "site_index":
                    return integer(value, 0, 4294967295, "site index", "AST");
                case "center_frequency":
                case "frequency":
                    return integer(value, v.frequency[0], v.frequency[1], name.replace("_", " "), "AST");
                case "filter":
                case "global_attenuator":
                    return integer(value, 0, 1, name.replace("_", " "), "AST");
                case "modulation":
                    if (!v.modulation.includes(String(value)))
                        throw new ArgumentError("AST", `modulation must be one of ${v.modulation.join(", ")}`, String(value));
                    return String(value);
                case "span":
                case "step":
                case "sampling_rate": {
                    const allowed = v[name];
                    if (!allowed.includes(Number(value)))
                        throw new ArgumentError("AST", `${name.replace("_", " ")} must be one of ${allowed.join(", ")}`, String(value));
                    return Number(value);
                }
                default:
                    return value;
            }
        });
    }
    /** Starts an analysis. Only the acknowledged modes answer; the others just start streaming to the frame listeners. */
    async startAnalysis(mode, parameters = [], options = {}) {
        const entry = this.data.enums.analysisModes.find((m) => m.value === mode);
        const checked = this.checkAnalysis(mode, parameters);
        const model = this.modelHint ?? (await this.model());
        if (entry?.removedOn.includes(model) && !options.allowRemoved)
            throw new ArgumentError("AST", `${mode} is marked removed on the ${model}`, mode);
        return this.connection.request("AST", [mode, ...checked], { response: entry?.acknowledged ?? false });
    }
    /** Soft key 1 leaves an analysis and resumes scanning (observed on the SDS100). */
    async leaveAnalysis() {
        return this.press("A");
    }
    /** APR is a toggle with no state flag; it is never retried. */
    async toggleAnalysisPause(mode) {
        const entry = this.data.enums.analysisModes.find((m) => m.value === mode);
        if (!entry?.pausable)
            throw new ArgumentError("APR", `${mode} cannot be paused with APR`, mode);
        return this.command("APR", [mode]);
    }
    /** PSI with the given parameters, unvalidated: the specification never defines them. No reply. */
    async configurePush(...parameters) {
        if (!parameters.length)
            throw new ArgumentError("PSI", "supply the PSI parameters; the specification omits their grammar (Uniden's client sends PSI,150; PSI,0 stops it)");
        this.followRawPush("PSI", parameters);
        return this.fire("PSI", parameters);
    }
    async configureWaterfallPush(onOff, fftType = 1) {
        return this.fire("PWF", [fftType, onOff]);
    }
    /** One GWF frame: 240 hex values (sdsctl: one frame per call, not a stream). */
    async waterfall(onOff = "ON", fftType = 1) {
        return this.command("GWF", [fftType, onOff]);
    }
    /** A binary waterfall frame read by configured length. The 240-byte default is the documented size. */
    async waterfallBinary(parameters = [1, "ON"], options = {}) {
        const request = options.requestCommand ?? "GW2";
        const response = options.responseCommand ?? "GW2";
        return this.transaction(async () => {
            this.connection.decoder.configureBinary(response, options.payloadBytes ?? 240);
            try {
                return await this.send(request, parameters, { expect: response });
            }
            finally {
                this.connection.decoder.configureBinary(response, null);
            }
        });
    }
    // Confirmation --------------------------------------------------------------------------------------
    /**
     * Polls `read` (default: the folded state) until `matches` holds or the timeout passes. The
     * radio applies changes on its own schedule, so one read after a command proves nothing.
     * Nothing is resent.
     */
    async confirm(matches, options = {}) {
        const timeout = options.timeout ?? 3000;
        const interval = options.interval ?? 200;
        if (!(timeout > 0) || !(interval > 0))
            throw new ArgumentError("confirm", "timeout and interval must be positive");
        const read = options.read ?? (() => this.state());
        const started = Date.now();
        const deadline = started + timeout;
        let polls = 0;
        for (;;) {
            const observed = await read();
            polls++;
            const now = Date.now();
            if (matches(observed))
                return { confirmed: true, observed, waited: now - started, polls };
            if (now >= deadline)
                return { confirmed: false, observed, waited: now - started, polls };
            await new Promise((r) => setTimeout(r, Math.min(interval, deadline - now)));
        }
    }
}
//# sourceMappingURL=scanner.js.map