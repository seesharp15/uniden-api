import { MenuEngine } from "./menu.js";
import { AudioFeed, SAMPLE_RATE, silence } from "./audio.js";
import { MSI_PROMPT, MSI_TYPE_ERROR, STS_TAIL, esc, inputLines, menuLines, popupLines, renderGlt, renderGsi, renderMsiInput, renderMsiPages, renderSts, scanLines, xmlReply } from "./render.js";
export const DEFAULT_TIMING = { popupMs: 2000, funcMs: 4000, knobIdleMs: 10_000, gsiLagMs: 1500, msiLagMs: 300, listLoadMs: 4000, dwellMs: 1500 };
const UNNAMED = 4294967295;
/** How long a soft key's level stays selected after its press, or after the last knob turn at that level (the owner). */
const SELECT_MS = 2000;
/** How long the alert light shows for a channel the knob or a hold lands on (not measured). */
const ALERT_MS = 2000;
/**
 * An On/Off row as the radio draws it: a name up to 20 characters padded to 20; a longer one cut to 18
 * and ended with the radio's two-byte "continues" glyph 0x06 0x07 (SDS100-BEHAVIOR.md 5).
 */
const onOffRow = (name, value) => `${name.length <= 20 ? name.padEnd(20) : `${name.slice(0, 18)}\x06\x07`}:${value}`;
const RECEIVE_BUFFER = 256;
/** A deterministic generator for anything random (which channel receives), from a seed. */
function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => {
        s ^= s << 13;
        s ^= s >>> 17;
        s ^= s << 5;
        return ((s >>> 0) % 10_000) / 10_000;
    };
}
export class EmulatedRadio {
    scenario;
    menu;
    timing;
    settings = new Map();
    log = [];
    clock;
    timers;
    random;
    // state
    volume;
    squelch;
    backlight;
    func = false;
    knob = null;
    holds = { system: false, department: false, site: false, channel: false };
    popup = null;
    programMode = false;
    dir = "Up";
    quickKeys = new Map();
    /** System quick keys switched in Set Quick Key Status, by `<list>:<key>`; on unless switched off. */
    systemQuickKeys = new Map();
    services;
    recording = false;
    closeCall;
    attenuator = false;
    receiving = false;
    pos = { list: 0, system: 0, site: 0, department: 0, channel: 0 };
    /**
     * A call on the channel at `pos`: received until `endsAt`, then held for the channel's delay until
     * `delayUntil`, then scanning resumes. Null while scanning between calls.
     */
    call = null;
    /** The recordings of calls, and the audio feed (AUF) that hands them over (audio.ts). */
    feed = new AudioFeed();
    callAudio;
    /** Where PSI's pushed documents go: the open port, or null while it is closed. */
    push = null;
    pushMs = 0;
    pushHandle = null;
    nextCallAt = 0;
    /** The level the knob steps: the soft key last pressed, for SELECT_MS or while the knob keeps turning it. */
    selected = null;
    /** Until when the current channel's alert light shows: through a call, or a while after the channel is landed on. */
    alertUntil = 0;
    /** When each soft key was last pressed: a second press within SELECT_MS releases its hold. */
    softKeyAt = new Map();
    /** The signal of the call being received, in dBm: each call comes in at its own strength. */
    callRssi = -86;
    lastIdleStepAt = 0;
    /** Modulation chosen with Func then soft key 3 (Mod), by site (trunked) or channel (conventional) Index. */
    modulation = new Map();
    serviceNames = new Map();
    /** Select Service: the row MSV marked, which the next E moves the cursor to (measured, SDS100-BEHAVIOR.md 4.7). */
    serviceMark = null;
    /** Lists loading after a monitor toggle: the radio answers nothing until this clears. */
    loadingUntil = 0;
    /** The screen as it was gsiLagMs ago, for GSI's lag. */
    screenChangedAt = 0;
    lastGsiContext = null;
    lastMenuSnapshot = null;
    timersHeld = [];
    popupHandle = null;
    funcHandle = null;
    knobHandle = null;
    sweepHandle = null;
    listeners = new Set();
    /** Set when a 257-byte line wedged the link: nothing answers until the port reopens. */
    wedged = false;
    /** Set when a quick-key toggle popup overlays the screen. */
    quickKeyNav = null;
    constructor(options) {
        this.scenario = options.scenario;
        this.timing = { ...DEFAULT_TIMING, ...(options.timing ?? {}), ...(options.scenario.dwellMs ? { dwellMs: options.scenario.dwellMs } : {}) };
        this.clock = options.clock ?? (() => Date.now());
        this.timers = options.timers ?? { setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: (h) => { clearTimeout(h); } };
        this.random = rng(options.seed ?? 1);
        this.callAudio = options.callAudio;
        this.menu = new MenuEngine({
            tree: options.menuTree,
            scenario: options.scenario,
            settings: this.settings,
            instanceValue: (kind, name) => {
                if (kind !== "favorites-list")
                    return undefined;
                const list = options.scenario.lists.find((l) => l.name === name);
                if (!list)
                    return undefined;
                return list.monitor ? "On" : "Off";
            },
            // measured: Set All Lists On/Off flashes "All Lists" / "Monitor On|Off" and turns every list on or off
            onAction: (name) => {
                if (name !== "Set All Lists On" && name !== "Set All Lists Off")
                    return false;
                const on = name === "Set All Lists On";
                for (const list of options.scenario.lists)
                    this.setMonitor(list.name, on);
                this.syncQuickKeys();
                this.flash(["All Lists", `Monitor ${on ? "On" : "Off"}`]);
                return true;
            },
            quickKeyRows: (listName) => {
                const pad = (n) => String(n).padStart(2, "0");
                if (listName === undefined)
                    return Array.from({ length: 100 }, (_, n) => {
                        const list = options.scenario.lists.find((l) => l.quickKey === String(n));
                        return list ? { name: `${pad(n)}:${list.name}`, value: this.quickKeys.get(String(n)) === "off" ? "Off" : "On" } : { name: `${pad(n)}:-----`, value: "---" };
                    });
                const systems = options.scenario.lists.find((l) => l.name === listName)?.systems ?? [];
                return Array.from({ length: 100 }, (_, n) => {
                    const system = systems.find((y) => y.quickKey === String(n));
                    return system ? { name: `${pad(n)}:${system.name}`, value: this.systemQuickKeys.get(`${listName}:${n}`) === "off" ? "Off" : "On" } : { name: `${pad(n)}:-----`, value: "---" };
                });
            },
            onQuickKey: (key, on, listName) => {
                const n = String(Number(key));
                if (listName === undefined)
                    this.quickKeys.set(n, on ? "on" : "off");
                else
                    this.systemQuickKeys.set(`${listName}:${n}`, on ? "on" : "off");
                this.syncQuickKeys();
            },
        });
        this.volume = options.scenario.settings.volume;
        this.squelch = options.scenario.settings.squelch;
        this.backlight = options.scenario.settings.backlight ?? 100;
        this.closeCall = options.scenario.settings.closeCall ?? "Off";
        this.services = options.scenario.settings.services ?? Array.from({ length: 47 }, (_, i) => (i < 25 ? "1" : "0"));
        for (const l of options.scenario.lists)
            if (l.quickKey !== undefined)
                this.quickKeys.set(l.quickKey, "on");
        for (const t of options.enums.serviceTypes)
            if (t.name)
                this.serviceNames.set(t.id, t.name);
        this.seedQuickKeySettings();
        this.pos = this.firstPosition();
        this.nextCallAt = this.clock() + this.idleGap();
        this.sweep();
    }
    // Scenario walk ---------------------------------------------------------------------------------
    /** The Index the radio would print for an object: a stable handle, unique across the scenario. */
    indexOf(kind, obj) {
        const lists = this.scenario.lists;
        const systems = lists.flatMap((l) => l.systems);
        switch (kind) {
            case "system":
                return 100 + systems.indexOf(obj);
            case "site":
                return 200 + systems.flatMap((x) => x.sites ?? []).indexOf(obj);
            case "department":
                return 300 + systems.flatMap((x) => x.departments).indexOf(obj);
            case "channel":
                return 500 + systems.flatMap((x) => x.departments.flatMap((d) => d.channels)).indexOf(obj);
        }
    }
    /**
     * The lists loaded for scanning: monitored in Select Lists to Monitor, and their quick key (if any) on.
     * The two are separate switches on the radio (SDS100-BEHAVIOR.md 1.2).
     */
    monitored() {
        return this.scenario.lists.filter((l) => l.monitor && (l.quickKey === undefined || this.quickKeys.get(l.quickKey) === "on"));
    }
    /** Whether the menu shows Select Service (S1=Exit), the service filter. */
    inServiceScreen() {
        return this.menu.level?.node.title === "Select Service (S1=Exit)";
    }
    /** A service type's slot in SVC's 47 flags, by the name the radio shows (Law Dispatch is PST2, slot 1). */
    serviceSlot(name) {
        const id = [...this.serviceNames].find(([, n]) => n === name)?.[0] ?? "";
        const n = Number(id.slice(3));
        if (id.startsWith("PST"))
            return n - 1;
        if (id.startsWith("CST"))
            return 36 + n;
        return -1;
    }
    /**
     * A service type's row as Select Service shows it: `---` when no channel of that type is in the lists
     * being scanned, otherwise On or Off from the filter (measured: Aircraft :---, Business :On).
     */
    serviceValue(name) {
        const slot = this.serviceSlot(name);
        const present = this.monitored().some((l) => l.systems.some((x) => x.departments.some((d) => d.channels.some((c) => this.serviceName(c.serviceType) === name))));
        if (!present || slot < 0)
            return "---";
        return this.services[slot] === "0" ? "Off" : "On";
    }
    /** Brings Select Service's rows up to date from the filter, before it is drawn or read. */
    refreshServiceRows() {
        for (const e of this.menu.level?.entries ?? [])
            e.value = this.serviceValue(e.name);
    }
    /** Select Lists to Monitor: the list's switch; turning it on also turns its own quick key on (measured, SDS100-BEHAVIOR.md 1.2). */
    setMonitor(name, on) {
        const list = this.scenario.lists.find((x) => x.name === name);
        if (!list)
            return;
        list.monitor = on;
        // measured 2026-10-03: switching a list leaves the radio silent while it loads (the menu exit timed out)
        if (this.timing.listLoadMs > 0)
            this.loadingUntil = this.clock() + this.timing.listLoadMs;
        if (on && list.quickKey !== undefined)
            this.quickKeys.set(list.quickKey, "on");
    }
    /** A quick key's state as FQK reports it: 0 no monitored list has it, 1 its list is monitored but the key is off, 2 on. */
    quickKeyState(key) {
        const list = this.scenario.lists.find((l) => l.quickKey === key && l.monitor);
        if (!list)
            return 0;
        return this.quickKeys.get(key) === "on" ? 2 : 1;
    }
    /** Whether a channel survives the filters: its service type on in Select Service Types, nothing on its path avoided. */
    scannable(system, department, channel) {
        if (system.avoid || department.avoid || channel.avoid)
            return false;
        const tag = Number(channel.serviceType ?? "");
        if (!Number.isFinite(tag) || !channel.serviceType)
            return true;
        const slot = tag >= 208 ? 37 + (tag - 208) : tag - 1;
        return this.services[slot] !== "0";
    }
    /** Nothing survives the filters: the radio shows Scan Mode / Nothing to Scan (SDS100-BEHAVIOR.md 1.6). */
    nothingToScan() {
        return !this.monitored().some((l) => l.systems.some((x) => x.departments.some((d) => d.channels.some((c) => this.scannable(x, d, c)))));
    }
    firstPosition() {
        return { list: 0, system: 0, site: 0, department: 0, channel: 0 };
    }
    at() {
        const lists = this.monitored();
        const list = lists[this.pos.list % Math.max(1, lists.length)];
        if (!list)
            return null;
        const system = list.systems[this.pos.system % Math.max(1, list.systems.length)];
        if (!system)
            return null;
        const department = system.departments[this.pos.department % Math.max(1, system.departments.length)];
        const channel = department?.channels[this.pos.channel % Math.max(1, department.channels.length)];
        const site = system.sites?.[this.pos.site % Math.max(1, system.sites.length)];
        return { list, system, department, channel, site };
    }
    /** The scenario objects at a position, for any list (not only the monitored ones). */
    channelsInScope() {
        const here = this.at();
        const lists = this.monitored();
        const out = [];
        lists.forEach((list, li) => {
            if ((this.holds.system || this.holds.site || this.holds.department || this.holds.channel) && here && list !== here.list)
                return;
            list.systems.forEach((system, si) => {
                if (system.avoid)
                    return;
                if ((this.holds.system || this.holds.site || this.holds.department) && here && system !== here.system)
                    return;
                system.departments.forEach((department, di) => {
                    if (department.avoid)
                        return;
                    if (this.holds.department && here && department !== here.department)
                        return;
                    department.channels.forEach((channel, ci) => {
                        if (!this.scannable(system, department, channel))
                            return;
                        // dispatch talks most; tac and talk channels less
                        const busy = ["1", "2", "3", "4"].includes(channel.serviceType ?? "") ? 3 : 1;
                        out.push({ list: li, system: si, department: di, channel: ci, weight: busy });
                    });
                });
            });
        });
        return out;
    }
    /** How long the radio scans between calls: two to seven seconds. */
    idleGap() {
        return 2000 + Math.floor(this.random() * 5000);
    }
    /** A call comes in on a channel the holds allow (the held channel itself under a channel hold). */
    startCall(now) {
        if (!this.holds.channel) {
            // every monitored list gets its turn (a big list would otherwise take nearly every call), then a
            // channel inside it, dispatch more often
            const all = this.channelsInScope();
            const listsWithChannels = [...new Set(all.map((c) => c.list))];
            const list = listsWithChannels[Math.floor(this.random() * listsWithChannels.length)];
            const pool = all.filter((c) => c.list === list);
            const total = pool.reduce((sum, c) => sum + c.weight, 0);
            if (!total)
                return;
            let pick = this.random() * total;
            const chosen = pool.find((c) => (pick -= c.weight) < 0) ?? pool[pool.length - 1];
            if (!chosen)
                return;
            const systemChanged = chosen.list !== this.pos.list || chosen.system !== this.pos.system;
            this.pos = { ...this.pos, list: chosen.list, system: chosen.system, department: chosen.department, channel: chosen.channel, site: systemChanged && !this.holds.site ? 0 : this.pos.site };
        }
        const here = this.at();
        const delay = Number(here?.channel?.delay ?? "2");
        const details = { list: here?.list.name ?? "", system: here?.system.name ?? "", department: here?.department?.name ?? "", channel: here?.channel?.name ?? "" };
        if (here?.channel?.frequency)
            details.frequency = here.channel.frequency;
        // a call's own audio sets how long it lasts; with none it is two to eight seconds of silence
        const pcm = this.callAudio?.(details) ?? null;
        const randomLength = 2000 + Math.floor(this.random() * 6000);
        const endsAt = now + (pcm ? Math.max(1000, Math.round((pcm.length / 2 / SAMPLE_RATE) * 1000)) : randomLength);
        this.callRssi = -105 + Math.floor(this.random() * 45);
        this.call = { endsAt, delayUntil: endsAt + Math.max(0, Number.isFinite(delay) ? delay : 2) * 1000, startedAt: now, details, pcm };
        this.receiving = true;
        this.alertUntil = endsAt;
        this.notify();
    }
    /** A call that ran its course, recorded while the audio feed is on (AUF hands it over). */
    recordCall(call) {
        if (!this.feed.on || !call.details || call.startedAt === undefined)
            return;
        this.feed.record(call.details, new Date(call.startedAt), new Date(call.endsAt), call.pcm ?? silence((call.endsAt - call.startedAt) / 1000));
    }
    /**
     * PSI,<ms>: the ScannerInfo document (GSI's) pushed every `ms` until PSI,0 or the port closes (measured on
     * the SDS100: PSI,250 pushes every 250 ms). The first comes at once, in place of a reply.
     */
    setPush(ms) {
        if (this.pushHandle)
            this.timers.clearTimeout(this.pushHandle);
        this.pushHandle = null;
        this.pushMs = ms > 0 ? Math.max(20, ms) : 0;
        if (!this.pushMs)
            return;
        const beat = () => {
            this.pushHandle = null;
            if (!this.push || !this.pushMs) {
                this.pushMs = 0;
                return;
            }
            this.push(xmlReply("PSI", renderGsi(this.gsiContext())));
            this.pushHandle = this.timers.setTimeout(beat, this.pushMs);
        };
        this.pushHandle = this.timers.setTimeout(beat, 0);
    }
    /** Between calls the radio sweeps: the sites of a trunked system (unless a site is held), then the next system. */
    idleStep() {
        const here = this.at();
        if (!here || this.holds.site || this.holds.channel)
            return;
        const dir = this.dir === "Up" ? 1 : -1;
        const sites = here.system.sites?.length ?? 0;
        if (sites > 1) {
            this.pos.site = (this.pos.site + dir + sites) % sites;
            if (this.pos.site !== 0 || this.holds.system || this.holds.department)
                return;
        }
        if (this.holds.system || this.holds.department)
            return;
        const lists = this.monitored();
        this.pos.system += dir;
        if (this.pos.system >= here.list.systems.length || this.pos.system < 0) {
            this.pos.list = (this.pos.list + dir + lists.length) % Math.max(1, lists.length);
            const next = lists[this.pos.list];
            this.pos.system = dir > 0 ? 0 : Math.max(0, (next?.systems.length ?? 1) - 1);
        }
        this.pos.site = 0;
    }
    /** One beat of scanning: a call runs its course, or the sweep moves on until the next call comes in. */
    tick() {
        if (this.menu.open || this.programMode)
            return;
        const now = this.clock();
        if (this.loadingUntil && now < this.loadingUntil)
            return;
        if (this.call) {
            const receiving = now < this.call.endsAt;
            if (receiving !== this.receiving) {
                this.receiving = receiving;
                // the call is over: the radio keeps its recording for the feed
                if (!receiving)
                    this.recordCall(this.call);
                this.notify();
            }
            if (now < this.call.delayUntil)
                return;
            this.call = null;
            this.receiving = false;
            this.nextCallAt = now + this.idleGap();
            this.notify();
            return;
        }
        if (now >= this.nextCallAt) {
            this.startCall(now);
            return;
        }
        if (now - this.lastIdleStepAt < Math.min(this.timing.dwellMs, 500))
            return; // measured: a site about every 0.5 s
        this.lastIdleStepAt = now;
        this.idleStep();
        this.notify();
    }
    /** NXT, PRV and the knob in a hold: the next channel in the held department, or the next department of the held system. */
    step() {
        this.stepLevel(this.holds.channel ? "channel" : this.holds.department ? "department" : this.holds.system ? "system" : "channel", this.dir === "Up" ? 1 : -1);
    }
    /**
     * The knob at a level: the next or previous system (of the lists being scanned), department (of the
     * system) or channel (of the department). Lower levels follow: a new system puts the held department and
     * channel on its first ones, a new department its first channel (the owner, 2026-10-03).
     */
    stepLevel(level, step) {
        const here = this.at();
        if (!here)
            return;
        if (level === "system") {
            const all = this.monitored().flatMap((list, li) => list.systems.map((_, si) => ({ li, si })));
            const at = all.findIndex((x) => x.li === this.pos.list % Math.max(1, this.monitored().length) && x.si === this.pos.system);
            const next = all[(Math.max(0, at) + step + all.length) % Math.max(1, all.length)];
            if (next)
                this.pos = { list: next.li, system: next.si, site: 0, department: 0, channel: 0 };
        }
        else if (level === "department") {
            const count = here.system.departments.length;
            if (count)
                this.pos = { ...this.pos, department: (this.pos.department + step + count) % count, channel: 0 };
        }
        else {
            const count = here.department?.channels.length ?? 0;
            if (count)
                this.pos = { ...this.pos, channel: (this.pos.channel + step + count) % count };
        }
        // a channel the knob lands on is selected, and its alert goes off as on a call (the owner, 2026-10-03)
        if (level === "channel" || this.holds.channel)
            this.alertUntil = this.clock() + ALERT_MS;
        this.call = null;
        this.receiving = false;
        this.nextCallAt = this.clock() + this.idleGap();
        this.touch();
    }
    /**
     * System, Dept or Channel (the owner, 2026-10-03): a level not held goes on hold and is selected; pressed
     * again within SELECT_MS the hold comes off; later, it is selected again (nothing on screen changes), so
     * the knob steps that level.
     */
    softKey(level) {
        const now = this.clock();
        const last = this.softKeyAt.get(level);
        this.softKeyAt.set(level, now);
        if (!this.holds[level]) {
            this.setHold(level, true);
            this.selected = { level, until: now + SELECT_MS };
            return;
        }
        if (last !== undefined && now - last < SELECT_MS) {
            this.setHold(level, false);
            if (this.selected?.level === level)
                this.selected = null;
            this.softKeyAt.delete(level);
            return;
        }
        this.selected = { level, until: now + SELECT_MS };
        this.touch();
    }
    sweep() {
        if (this.sweepHandle)
            this.timers.clearTimeout(this.sweepHandle);
        this.sweepHandle = this.timers.setTimeout(() => {
            this.tick();
            this.sweep();
        }, Math.min(500, this.timing.dwellMs));
        this.timersHeld.push(this.sweepHandle);
    }
    /** The menu's Set FL Quick Key for each list starts at the scenario's quick key. */
    seedQuickKeySettings() {
        for (const l of this.scenario.lists)
            this.settings.set(this.quickKeySettingKey(l.name), l.quickKey ?? ".");
    }
    quickKeySettingKey(listName) {
        return `${this.menu.tree.root.name} > Manage Favorites > ${listName} > Set FL Quick Key`;
    }
    /** A quick key chosen in Manage Favorites takes effect: the F0 row shows it and Quick Key Navigation toggles it. */
    syncQuickKeys() {
        for (const l of this.scenario.lists) {
            const chosen = this.settings.get(this.quickKeySettingKey(l.name));
            const wanted = chosen === undefined || chosen === "." || chosen === "Off" ? undefined : String(Number(chosen));
            if (wanted === l.quickKey)
                continue;
            if (l.quickKey !== undefined)
                this.quickKeys.delete(l.quickKey);
            if (wanted !== undefined) {
                l.quickKey = wanted;
                this.quickKeys.set(wanted, "on");
            }
            else
                delete l.quickKey;
        }
    }
    // Screens ---------------------------------------------------------------------------------------
    screenKind() {
        if (this.programMode)
            return "program";
        if (this.menu.open)
            return "menu";
        if (this.quickKeyNav)
            return "quick-key-nav";
        if (this.popup)
            return "popup";
        if (this.knob)
            return "knob";
        if (this.func)
            return "func";
        if (this.holds.channel || this.holds.department || this.holds.site || this.holds.system)
            return "hold";
        return "scanning";
    }
    touch() {
        this.screenChangedAt = this.clock();
        this.notify();
    }
    /** Tells listeners the screen moved on (scanning, a call) without restarting GSI's lag. */
    notify() {
        for (const l of this.listeners)
            l(this.screenKind());
    }
    /**
     * A quick-key status row as the specification's example reads (`F0:01234-6*789`, RC2 p.18): a
     * digit where that quick key is assigned, `-` where it is not, `*` on the one being scanned now.
     */
    qkRow(assigned, current) {
        // the owner's radio: the key being scanned shows its digit and blinks (digit, then a space)
        const blinkOff = Math.floor(this.clock() / 500) % 2 === 1;
        return Array.from({ length: 10 }, (_, i) => {
            const k = String(i);
            if (k === current)
                return blinkOff ? " " : k;
            return assigned.has(k) ? k : "-";
        }).join("");
    }
    fqkRow() {
        const here = this.at();
        const current = here?.list.quickKey;
        const blinkOff = Math.floor(this.clock() / 500) % 2 === 1;
        return Array.from({ length: 10 }, (_, i) => {
            const k = String(i);
            const state = this.quickKeyState(k);
            if (state === 0)
                return "-";
            if (state === 1)
                return "*";
            return k === current && blinkOff ? " " : k;
        }).join("");
    }
    sqkRow() {
        const here = this.at();
        const assigned = new Set((here?.list.systems ?? []).map((x) => x.quickKey).filter((q) => q !== undefined).map((q) => String(Number(q) % 10)));
        return this.qkRow(assigned, here?.system.quickKey === undefined ? undefined : String(Number(here.system.quickKey) % 10));
    }
    dqkRow() {
        const here = this.at();
        const assigned = new Set((here?.system.departments ?? []).map((d) => d.quickKey).filter((q) => q !== undefined).map((q) => String(Number(q) % 10)));
        return this.qkRow(assigned, here?.department?.quickKey === undefined ? undefined : String(Number(here.department.quickKey) % 10));
    }
    scanScreenLines() {
        const here = this.at();
        const trunk = here?.system.type !== "Conventional";
        const chan = here?.channel;
        const onChannel = this.showsChannel();
        const status = onChannel && chan ? chan.name : trunk ? "ID Scanning..." : "Scanning...";
        const freq = trunk ? (here?.site?.frequencies[0] ?? "   0.000000") : (chan?.frequency ?? "0.0000");
        const tgid = chan?.tgid && /^\d+$/.test(chan.tgid) ? `${Number(chan.tgid).toString(16).toUpperCase()}h` : chan?.tgid;
        const lines = scanLines({
            clock: new Date(this.clock()),
            fqk: this.fqkRow(),
            sqk: this.sqkRow(),
            dqk: this.dqkRow(),
            volume: this.volume,
            squelch: this.squelch,
            tag: "--.--.---",
            system: here?.system.name ?? "",
            list: here?.list.name ?? "",
            department: onChannel || this.holds.department ? (here?.department?.name ?? "") : "",
            site: here?.site?.name ?? "",
            status,
            nac: trunk ? here?.site?.nac : undefined,
            frequency: Number(freq).toFixed(6).padStart(10),
            systemType: here?.system.type ?? "",
            rssi: this.receiving ? `${this.callRssi}dBm`.padEnd(8) : "---     ",
            noise: String(12000 + Math.floor(this.random() * 20000)),
            meter: this.receiving ? this.signalGlyphs() : "",
            icons: this.dir === "Up" ? "\x1a\x1b" : "\x1c\x1d", // the scan direction: up arrow, or down arrow
            knob: this.knob ? { kind: this.knob, level: this.knob === "volume" ? this.volume : this.squelch, battery: this.scenario.settings.battery ?? "BATT 4.18V" } : undefined,
            func: this.func,
            highlight: ["system", "department", "site", "channel"].filter((level) => this.holds[level]),
            call: onChannel && chan ? { tgid: trunk ? tgid : undefined, service: this.serviceName(chan.serviceType) } : undefined,
        });
        return lines;
    }
    /**
     * Scan Mode / Nothing to Scan, byte for byte as the radio sends it: some of its text sits in the
     * style fields (SDS100-BEHAVIOR.md 1.6, captures/2026-10-03-menu-edits/08-load-on-exit.json).
     */
    nothingToScanSts() {
        const lines = this.scanScreenLines().slice(0, 4).map((l) => ({ text: l.text, style: l.style ?? "" }));
        const blank = (n = 30) => " ".repeat(n);
        const rows = [
            ...lines.map((l) => [l.text.padEnd(30).slice(0, 30), (l.style || blank()).padEnd(30)]),
            [blank(24), blank(24)],
            [blank(), blank()],
            [blank(24), blank(24)],
            [blank(), blank()],
            ["Scan Mode", " Nothing to   "],
            [blank(24), "Scan" + " ".repeat(26)],
            [blank(), blank()],
            [blank(), "Sys ID: ---     TGID: ---     "],
            [blank(), "RFSS ID: ---    Site ID: ---  "],
            [blank(), `WACN: ---       NOISE:${String(12000 + Math.floor(this.random() * 20000)).padEnd(8)}`],
            [blank(), "Unknown         RSSI: ---     "],
            [blank(), blank()],
            [blank(), " SYSTEM      DEPT     CHANNEL "],
        ];
        return ["STS", "00001010100000000", ...rows.flat(), ...STS_TAIL].join(",");
    }
    /** Whether the screen shows a channel: during a call and its delay, and always under a channel hold. */
    showsChannel() {
        return this.call !== null || this.holds.channel;
    }
    /** A channel's service type (an RR tag id) by the name the radio shows: 2 is Law Dispatch. */
    serviceName(tag) {
        if (!tag)
            return undefined;
        const n = Number(tag);
        return this.serviceNames.get(n >= 208 ? `CST${n - 207}` : `PST${n}`);
    }
    sts() {
        if (this.programMode)
            return renderSts([{ text: "Remote Mode", large: true }, { text: "Keypad Lock", large: true }, ...Array.from({ length: 8 }, () => ({ text: "", large: true }))], STS_TAIL);
        // a popup is drawn over whatever is under it, a menu included (Set All Lists On/Off flashes there)
        if (this.popup)
            return renderSts(popupLines(this.popup[0] ?? "", this.popup[1] ?? ""), ["1", "1", "0", "0", "", "", "0", "OFF", "3"]);
        if (this.menu.open) {
            const l = this.menu.level;
            if (l?.input) {
                const value = l.input.text;
                const added = l.node.input?.addedInformation ?? "";
                return renderSts(inputLines(this.menu.title, value, l.input.fresh ? 0 : value.length, added), STS_TAIL);
            }
            if (l?.confirm) {
                // measured: ten large rows, the question and Yes="E" / No="." and nothing else
                return renderSts([...l.confirm.lines.map((text) => ({ text, large: true })), ...Array.from({ length: 10 - l.confirm.lines.length }, () => ({ text: "", large: true }))], STS_TAIL);
            }
            if (l && (l.node.type === "info" || l.node.type === "prompt")) {
                return renderSts([{ text: this.menu.title, style: "_".repeat(24), large: true }, ...(l.node.notes ?? []).slice(0, 8).map((n) => ({ text: n, large: true })), { text: "Press Any Key", large: true }].slice(0, 10), STS_TAIL);
            }
            if (this.inServiceScreen())
                this.refreshServiceRows();
            const entries = l?.entries.map((e) => (e.value !== undefined ? onOffRow(e.name, e.value) : e.name)) ?? [];
            return renderSts(menuLines(this.menu.title, entries, l?.cursor ?? 0), STS_TAIL);
        }
        if (this.quickKeyNav) {
            // measured: the typed digits, then the favorites keys of the first digit's decade, S- and D- rows
            const digits = this.quickKeyNav.digits;
            const decade = Number(digits[0] ?? 0);
            const keys = Array.from({ length: 10 }, (_, i) => {
                const k = String(decade * 10 + i);
                const state = this.quickKeyState(k);
                return state === 0 ? "-" : state === 1 ? "*" : String(i);
            }).join("");
            const blank = () => ({ text: "", large: true });
            return renderSts([{ text: "Quick Key Navigation", style: "_".repeat(24), large: true }, { text: digits, style: " ".repeat(digits.length) + "*", large: true }, blank(), blank(), { text: `F${decade}:${keys}`, large: true }, { text: "S-:----------", large: true }, { text: "D-:----------", large: true }, blank(), blank(), blank()], STS_TAIL);
        }
        if (this.nothingToScan())
            return this.nothingToScanSts();
        return renderSts(this.scanScreenLines(), STS_TAIL);
    }
    gsiContext() {
        if (this.menu.open)
            return { mode: "Menu tree", screen: this.menu.level?.confirm ? "plain_text" : this.menu.level?.input ? "menu_input" : "menu_selection", dualWatch: { pri: "Off", cc: "Off", wx: "Off" }, property: this.property(), menuIndex: this.menu.depth };
        if (this.quickKeyNav)
            return { mode: "Menu tree", screen: "menu_input", dualWatch: { pri: "Off", cc: "Off", wx: "Off" }, property: this.property() };
        if (this.nothingToScan())
            return { mode: "Scan Mode", screen: "conventional_scan", dualWatch: { pri: "Off", cc: "Off", wx: "Off" }, property: this.property() };
        const here = this.at();
        const trunk = here?.system.type !== "Conventional";
        const held = this.holds.channel;
        const mode = trunk ? (held ? "Trunk Scan Hold" : "Trunk Scan") : held ? "Scan Hold" : "Scan Mode";
        const screen = trunk ? "trunk_scan" : "conventional_scan";
        const dbCounter = this.scenario.databaseCounter ?? 0;
        const ctx = {
            mode,
            screen,
            list: here ? { name: here.list.name, index: this.pos.list, qKey: here.list.quickKey ?? "None", nTag: here.list.numberTag ?? "None", dbCounter } : undefined,
            system: here ? { name: here.system.name, index: this.indexOf("system", here.system), type: here.system.type, qKey: here.system.quickKey ?? "None", nTag: here.system.numberTag ?? "None", hold: this.holds.system, avoid: "Off" } : undefined,
            dualWatch: { pri: "Off", cc: this.closeCall === "Off" ? "Off" : this.closeCall === "CC DND" ? "DND" : "PRI", wx: "Off" },
            property: this.property(),
            popup: this.popup ?? undefined,
        };
        if (here && trunk) {
            const named = this.showsChannel();
            ctx.department = (named || this.holds.department) && here.department ? { name: here.department.name, index: this.indexOf("department", here.department), qKey: "None", hold: this.holds.department, avoid: "Off" } : { index: UNNAMED, qKey: "None", hold: this.holds.department, avoid: "Off" };
            ctx.tgid = named && here.channel ? { index: this.indexOf("channel", here.channel), tgid: `TGID:${here.channel.tgid ?? ""}`, name: here.channel.name, hold: this.holds.channel, nTag: "None" } : { index: UNNAMED, tgid: "TGID: ---", hold: this.holds.channel, nTag: "None" };
            if (here.site)
                ctx.site = { name: here.site.name, index: this.indexOf("site", here.site), qKey: "None", hold: this.holds.site, mod: this.modulation.get(this.indexOf("site", here.site)) ?? "NFM" };
            if (here.site)
                ctx.siteFrequency = { freq: Number(here.site.frequencies[0] ?? "0").toFixed(6).padStart(10), nac: here.site.nac ?? "0", search: here.site.nacSearch === true };
            // Measured on the owner's radio: a site hold puts "SITE HOLD" in InfoArea1 (captures/live-gsi.bin).
            // The texts for the other holds have not been captured yet; they stay out until they are.
            if (this.holds.site)
                ctx.infoArea1 = "SITE HOLD";
            ctx.overwrite = named ? undefined : here.site?.nacSearch ? "ID Searching..." : "ID Scanning...";
        }
        else if (here) {
            ctx.department = here.department ? { name: here.department.name, index: this.indexOf("department", here.department), qKey: "None", hold: this.holds.department, avoid: "Off" } : { index: UNNAMED, qKey: "None", hold: this.holds.department, avoid: "Off" };
            if (here.channel)
                ctx.conv = { name: here.channel.name, index: this.indexOf("channel", here.channel), freq: ` ${Number(here.channel.frequency ?? "0").toFixed(6).padStart(10)}MHz`, mod: this.modulation.get(this.indexOf("channel", here.channel)) ?? here.channel.modulation ?? "NFM", hold: this.holds.channel, nTag: "None", avoid: "Off" };
        }
        return ctx;
    }
    property() {
        return { F: this.func ? "On" : "Off", VOL: this.volume, SQL: this.squelch, Sig: this.receiving ? this.signalLevel() : 0, Att: this.attenuator ? "On" : "Off", Rec: this.recording ? "On" : "Off", KeyLock: "Off", P25Status: this.receiving ? "Data" : "None", Mute: this.receiving ? "Unmute" : "Mute", Backlight: this.backlight, A_Led: this.alertLight(), Dir: this.dir, Rssi: this.receiving ? String(this.callRssi) : "-999" };
    }
    /** The signal of the call as the radio's 0-5 Sig and its two meter glyphs, from its RSSI. */
    signalLevel() {
        return Math.max(1, Math.min(5, Math.round((this.callRssi + 110) / 9)));
    }
    signalGlyphs() {
        const level = this.signalLevel();
        const pair = level >= 5 ? "\xae\xaf" : level >= 4 ? "\xac\xad" : level >= 2 ? "\xaa\xab" : "\xa8\xa9";
        return pair;
    }
    /**
     * The alert light (GSI A_Led): the color of the channel just selected (a call on it, the knob or a
     * channel hold landing on it), if its favorites list gives it one, lit for the pattern: On steady, Slow Blink once a second, Fast Blink twice a second. Off otherwise. How fast the radio blinks, and whether A_Led itself blinks, are not measured.
     */
    alertLight() {
        const channel = this.clock() < this.alertUntil ? this.at()?.channel : undefined;
        const color = channel?.alertColor;
        if (!color || color === "Off")
            return "Off";
        // half of a fast blink (250 ms) is shorter than a status poll, so a poller never misses the light twice running
        const period = channel.alertPattern === "Slow Blink" ? 1000 : channel.alertPattern === "Fast Blink" ? 500 : 0;
        if (period && this.clock() % period >= period / 2)
            return "Off";
        return color;
    }
    /** GSI trails the screen by gsiLagMs: within that window the previous context is reported. */
    gsi() {
        const ctx = this.gsiContext();
        const now = this.clock();
        if (this.timing.gsiLagMs > 0 && this.lastGsiContext && now - this.screenChangedAt < this.timing.gsiLagMs)
            return xmlReply("GSI", renderGsi(this.lastGsiContext));
        this.lastGsiContext = ctx;
        return xmlReply("GSI", renderGsi(ctx));
    }
    msi() {
        if (!this.menu.open || this.quickKeyNav)
            return xmlReply("MSI", MSI_TYPE_ERROR);
        const l = this.menu.level;
        // a Confirm? screen: an MSI with no name, only its footer (measured); info pages: TypeError
        if (l?.confirm)
            return xmlReply("MSI", MSI_PROMPT);
        if (l && this.inServiceScreen()) {
            this.refreshServiceRows();
            const row = l.entries[l.cursor];
            const value = row ? onOffRow(row.name, row.value ?? "---") : "";
            return xmlReply("MSI", `<MSI Name="${esc(this.menu.title)}" Index="4293037708" MenuType="TypeSelect" Value="${esc(value)}" Selected="${this.serviceMark ?? l.cursor}" >\r  <Footer No="1" EOT="1"/>\r</MSI>`);
        }
        if (!l || l.node.type === "info" || l.node.type === "prompt")
            return xmlReply("MSI", MSI_TYPE_ERROR);
        const now = this.clock();
        if (this.timing.msiLagMs > 0 && this.lastMenuSnapshot && now - this.lastMenuSnapshot.at < this.timing.msiLagMs)
            return this.lastMenuSnapshot.msi;
        let document;
        if (l.input)
            document = renderMsiInput(this.menu.title, l.input.text, l.node.input?.maxLength ?? 16, l.node.input?.enableKeys ?? "0123456789", l.node.input?.addedInformation);
        else {
            const current = this.menu.current();
            const items = this.menu.listed().map((e) => ({ name: e.name, index: e.index, value: e.value }));
            const value = current ? (current.value !== undefined ? `${current.name.padEnd(20).slice(0, 20)}:${current.value}` : current.name) : "";
            const pages = renderMsiPages(this.menu.title, value, current?.index ?? 0, items);
            // measured: each read hands out the next page and wraps; a key starts again at page 1
            const page = l.page % pages.length;
            l.page = (page + 1) % pages.length;
            return xmlReply("MSI", pages[page] ?? "");
        }
        return xmlReply("MSI", document);
    }
    glt(kind, parent) {
        const rows = [];
        const lists = this.scenario.lists;
        switch (kind) {
            case "FL":
                lists.forEach((l, i) => rows.push(`<FL Index="${i}" Name="${esc(l.name)}" Monitor="${(l.quickKey !== undefined ? this.quickKeys.get(l.quickKey) === "on" : l.monitor) ? "On" : "Off"}" Q_Key="${l.quickKey ?? "None"}" N_Tag="${l.numberTag ?? "None"}" />`));
                break;
            case "SYS": {
                const list = lists[Number(parent ?? 0)];
                for (const s of list?.systems ?? [])
                    rows.push(`<SYS Index="${this.indexOf("system", s)}" Name="${esc(s.name)}" Avoid="Off" SystemType="${esc(s.type)}" Q_Key="${s.quickKey ?? "None"}" N_Tag="${s.numberTag ?? "None"}" />`);
                break;
            }
            case "DEPT":
            case "SITE": {
                const system = lists.flatMap((l) => l.systems).find((x) => this.indexOf("system", x) === Number(parent));
                if (kind === "DEPT")
                    for (const d of system?.departments ?? [])
                        rows.push(`<DEPT Index="${this.indexOf("department", d)}" Name="${esc(d.name)}" Avoid="Off" Q_Key="None" />`);
                else
                    for (const x of system?.sites ?? [])
                        rows.push(`<SITE Index="${this.indexOf("site", x)}" Name="${esc(x.name)}" Avoid="Off" Q_Key="None" />`);
                break;
            }
            case "SFREQ": {
                const site = lists.flatMap((l) => l.systems.flatMap((x) => x.sites ?? [])).find((x) => this.indexOf("site", x) === Number(parent));
                (site?.frequencies ?? []).forEach((f, i) => rows.push(`<SFREQ Index="${600 + i}" Freq="${Number(f).toFixed(6)}MHz" />`));
                break;
            }
            case "CFREQ":
            case "TGID": {
                const dept = lists.flatMap((l) => l.systems.flatMap((x) => x.departments)).find((d) => this.indexOf("department", d) === Number(parent));
                for (const c of dept?.channels ?? [])
                    rows.push(kind === "TGID" ? `<TGID Index="${this.indexOf("channel", c)}" Name="${esc(c.name)}" Avoid="Off" TGID="${esc(c.tgid ?? "")}" N_Tag="None" />` : `<CFREQ Index="${this.indexOf("channel", c)}" Name="${esc(c.name)}" Avoid="Off" Freq="${esc(c.frequency ?? "")}MHz" Mod="${c.modulation ?? "NFM"}" N_Tag="None" />`);
                break;
            }
            default:
                return null;
        }
        const pages = Math.max(1, Math.ceil(rows.length / 20));
        return Array.from({ length: pages }, (_, p) => xmlReply("GLT", renderGlt(rows, p))).join("\r");
    }
    // Keys --------------------------------------------------------------------------------------------
    flash(lines, ms = this.timing.popupMs) {
        this.popup = lines;
        if (this.popupHandle)
            this.timers.clearTimeout(this.popupHandle);
        this.popupHandle = this.timers.setTimeout(() => {
            this.popup = null;
            this.touch();
        }, ms);
        this.touch();
    }
    lightFunc() {
        this.func = true;
        if (this.funcHandle)
            this.timers.clearTimeout(this.funcHandle);
        this.funcHandle = this.timers.setTimeout(() => {
            this.func = false;
            this.touch();
        }, this.timing.funcMs);
        this.touch();
    }
    armKnob() {
        if (this.knobHandle)
            this.timers.clearTimeout(this.knobHandle);
        this.knobHandle = this.knob
            ? this.timers.setTimeout(() => {
                this.knob = null;
                this.touch();
            }, this.timing.knobIdleMs)
            : null;
    }
    press(key, mode = "P") {
        if (mode === "R")
            return; // a release ends a hold-down; the press already happened
        // A popup swallows the next key.
        if (this.popup) {
            this.popup = null;
            if (this.popupHandle)
                this.timers.clearTimeout(this.popupHandle);
            this.touch();
            return;
        }
        const func = this.func;
        if (key !== "F" && func) {
            this.func = false;
            if (this.funcHandle)
                this.timers.clearTimeout(this.funcHandle);
        }
        if (this.menu.open) {
            this.menuKey(key);
            return;
        }
        if (this.quickKeyNav) {
            this.quickKeyNavKey(key);
            return;
        }
        switch (key) {
            case "F":
                // Func again while lit releases it (the owner, 2026-10-03)
                if (func) {
                    this.func = false;
                    if (this.funcHandle)
                        this.timers.clearTimeout(this.funcHandle);
                    this.touch();
                }
                else
                    this.lightFunc();
                return;
            case "M":
                this.knob = null;
                this.menu.openMnu("TOP");
                this.touch();
                return;
            case "^":
                this.knob = func ? "squelch" : this.knob ? null : "volume";
                this.armKnob();
                this.touch();
                return;
            case ">":
            case "<":
                if (this.knob) {
                    const step = key === ">" ? 1 : -1;
                    if (this.knob === "volume")
                        this.volume = Math.max(0, Math.min(15, this.volume + step));
                    else
                        this.squelch = Math.max(0, Math.min(15, this.squelch + step));
                    this.armKnob();
                }
                else {
                    this.dir = key === ">" ? "Up" : "Down";
                    const now = this.clock();
                    const selected = this.selected && now < this.selected.until ? this.selected.level : null;
                    // a selected level is stepped; once the selection has run out the knob is itself again, holds or not
                    if (selected && this.selected) {
                        this.stepLevel(selected, key === ">" ? 1 : -1);
                        this.selected.until = now + SELECT_MS;
                    }
                    else if (this.call) {
                        // a turn while a call is coming in moves past it and scanning carries on (the owner, 2026-10-03)
                        this.call = null;
                        this.receiving = false;
                        this.nextCallAt = this.clock() + this.idleGap();
                        this.idleStep();
                    }
                }
                this.touch();
                return;
            case "V":
                this.backlight = this.backlight ? 0 : 100;
                this.touch();
                return;
            case "A":
                if (func) {
                    this.closeCall = this.closeCall === "Off" ? "CC Priority" : this.closeCall === "CC Priority" ? "CC DND" : "Off";
                    this.flash(["Close Call", this.closeCall === "Off" ? "CC Off" : this.closeCall]);
                    return;
                }
                this.softKey("system");
                return;
            case "B":
                if (func) {
                    this.setHold("site", !this.holds.site);
                    return;
                }
                this.softKey("department");
                return;
            case "C":
                if (func) {
                    this.cycleModulation();
                    return;
                }
                this.softKey("channel");
                return;
            case "4":
                if (func) {
                    this.attenuator = !this.attenuator;
                    this.flash(["Attenuator", this.attenuator ? "On" : "Off"]);
                    return;
                }
                this.quickKeyNav = { digits: key };
                this.touch();
                return;
            case "Y":
                if (func) {
                    this.recording = !this.recording;
                    this.flash([this.recording ? "Recording Started" : "Recording Stopped", ""]);
                    return;
                }
                this.flash(["Nothing to Replay", ""]);
                return;
            case "L":
                this.flash(["Avoid", "Temporary Avoid"]);
                return;
            default:
                // Func then a number is that key's function (dimmer, weather, display mode...), not a quick key
                if (/^\d$/.test(key) && !func) {
                    this.quickKeyNav = { digits: key };
                    this.touch();
                    return;
                }
                // those functions, Q.SRCH, PRI and ZIP/SERVICES are not emulated (the owner, 2026-10-03)
                if (func || key === "Z")
                    this.flash(["Connect your radio", "for this feature"]);
        }
    }
    /**
     * Func then soft key 3 (Mod): the next modulation for the site being scanned (trunked: AUTO, NFM, FM)
     * or the channel on screen (conventional: AUTO, AM, NFM, FM, WFM, FMB). The popup is this emulator's
     * guess at how the radio shows it; it has not been captured.
     */
    cycleModulation() {
        const here = this.at();
        if (!here)
            return;
        const trunk = here.system.type !== "Conventional";
        const target = trunk ? here.site : here.channel;
        if (!target)
            return;
        const index = trunk ? this.indexOf("site", target) : this.indexOf("channel", target);
        const modes = trunk ? ["AUTO", "NFM", "FM"] : ["AUTO", "AM", "NFM", "FM", "WFM", "FMB"];
        const now = this.modulation.get(index) ?? (trunk ? "AUTO" : (here.channel?.modulation ?? "AUTO"));
        const next = modes[(modes.indexOf(now) + 1) % modes.length] ?? "AUTO";
        this.modulation.set(index, next);
        this.flash(["Modulation", next]);
    }
    /**
     * A hold on or off. Only a site hold flashes a popup ("Site Hold On"); system, department and channel
     * holds have none, only the held row highlighted (the owner, 2026-10-03). Releasing a hold lets the
     * scanning carry on.
     */
    setHold(kind, on) {
        this.holds[kind] = on;
        if (kind === "channel") {
            if (on && !this.call)
                this.landOnChannel();
            if (!on) {
                this.call = null;
                this.receiving = false;
                this.nextCallAt = this.clock() + this.idleGap();
            }
            this.touch();
            return;
        }
        // only a site hold flashes its popup; system and department holds just highlight their row (the owner)
        if (kind === "site")
            this.flash([`Site Hold ${on ? "On" : "Off"}`, ""]);
        else
            this.touch();
    }
    /**
     * A channel hold taken between calls lands on a channel of the department being scanned (the last
     * call's), picked at random among those the filters let through (the owner, 2026-10-03); during a call
     * it holds that call's channel. A department with a single channel holds that one.
     */
    landOnChannel() {
        const here = this.at();
        if (!here)
            return;
        const channelsOf = (keep) => here.system.departments
            .map((department, index) => ({ department, index }))
            .filter(({ department }) => keep(department))
            .flatMap(({ department, index }) => department.channels.map((channel, ci) => ({ index, ci, ok: this.scannable(here.system, department, channel) })).filter((c) => c.ok));
        // the department being scanned (the last call's); one channel there is the one held
        const pool = channelsOf((department) => department === here.department);
        const pick = pool[Math.floor(this.random() * pool.length)];
        if (!pick)
            return;
        this.pos = { ...this.pos, department: pick.index, channel: pick.ci };
        this.alertUntil = this.clock() + ALERT_MS;
    }
    /** Quick Key Navigation: digits build a quick key 1-99, E takes it and toggles the list, Menu or Avoid leaves. */
    quickKeyNavKey(key) {
        const nav = this.quickKeyNav;
        if (!nav)
            return;
        if (/^\d$/.test(key) && nav.digits.length < 2) {
            nav.digits += key;
            this.touch();
            return;
        }
        if (key === "E") {
            // measured: a key whose list is monitored toggles and scanning resumes at once (no popup seen at 0.5 s);
            // any other number is refused and the screen stays
            const qk = String(Number(nav.digits));
            const state = this.quickKeyState(qk);
            if (state !== 0) {
                this.quickKeys.set(qk, state === 2 ? "off" : "on");
                this.quickKeyNav = null;
                this.pos = this.firstPosition();
                this.touch();
            }
            return;
        }
        if (key === "M" || key === "L" || key === "A") {
            this.quickKeyNav = null;
            this.touch();
        }
    }
    menuKey(key) {
        const l = this.menu.level;
        if (l?.input) {
            const r = this.menu.inputKey(key);
            if (r !== "nothing" || key === "A" || key === "L") {
                if (key === "A" || key === "L")
                    this.menu.close();
                this.menuChanged();
            }
            return;
        }
        if (l?.confirm) {
            // Confirm? / Confirm Delete?: E (or the knob push) goes ahead, any other key goes back
            this.menu.answerConfirm(key === "E" || key === "^");
            this.menuChanged();
            return;
        }
        if (l && (l.node.type === "info" || l.node.type === "prompt")) {
            // Press Any Key leaves the info screen back to its parent.
            this.menu.back();
            this.menuChanged();
            return;
        }
        if (this.inServiceScreen() && (key === "E" || key === "^" || key === "A")) {
            const level = this.menu.level;
            if (key === "A") {
                this.serviceMark = null;
                this.menu.back(); // S1=Exit
            }
            else if (level && this.serviceMark !== null) {
                level.cursor = Math.max(0, Math.min(level.entries.length - 1, this.serviceMark));
                this.serviceMark = null;
            }
            else {
                const row = this.menu.current();
                const slot = row ? this.serviceSlot(row.name) : -1;
                if (row && slot >= 0 && this.serviceValue(row.name) !== "---")
                    this.services[slot] = this.services[slot] === "0" ? "1" : "0";
            }
            this.menuChanged();
            return;
        }
        if (this.inServiceScreen())
            this.serviceMark = null;
        switch (key) {
            case ">":
                this.menu.turn(1);
                break;
            case "<":
                this.menu.turn(-1);
                break;
            case "E":
            case "^":
                this.enterMenuEntry();
                break;
            case "M":
                this.menu.back();
                break;
            case "A":
            case "L":
                this.menu.close();
                break;
            default:
                return;
        }
        this.menuChanged();
    }
    enterMenuEntry() {
        const l = this.menu.level;
        const entry = this.menu.current();
        const result = this.menu.enter();
        if (result === "flipped" && l?.node.type === "instance-list" && l.node.instanceOf === "favorites-list" && entry)
            this.setMonitor(entry.name, entry.value === "On");
    }
    menuChanged() {
        this.lastMenuSnapshot = this.lastMenuSnapshot && this.menu.open ? { ...this.lastMenuSnapshot, at: this.clock() } : null;
        this.syncQuickKeys();
        this.touch();
    }
    // Commands ------------------------------------------------------------------------------------------
    /** One command line (without its CR) to one reply (without its CR), or null for silence. */
    reply(line) {
        if (this.wedged)
            return null;
        if (line.length + 1 > RECEIVE_BUFFER) {
            if (line.length + 1 === RECEIVE_BUFFER + 1) {
                this.wedged = true;
                return null;
            }
            return "ERR";
        }
        this.log.push(line);
        if (this.log.length > 500)
            this.log.shift();
        if (this.loadingUntil && this.clock() < this.loadingUntil)
            return null; // loading a list: nothing answers
        this.loadingUntil = 0;
        // the audio feed's tab-layer lines: AUF<TAB>fields<TAB>checksum (audio.ts)
        if (line.startsWith("AUF\t"))
            return this.feed.reply(line.split("\t").slice(1, -1), !this.menu.open && !this.programMode);
        const [name = "", ...args] = line.split(",");
        const inMenu = this.menu.open;
        switch (name) {
            case "MDL":
                return "MDL,SDS100";
            case "VER":
                return `VER,${this.scenario.firmware}`;
            case "VOL":
            case "SQL": {
                if (args.length > 1)
                    return "ERR";
                if (args.length === 1) {
                    const n = Number(args[0]);
                    const v = Number.isInteger(n) ? Math.max(0, Math.min(15, n)) : 0; // the radio coerces garbage
                    if (name === "VOL")
                        this.volume = v;
                    else
                        this.squelch = v;
                    this.touch();
                    return `${name},OK`;
                }
                return `${name},${name === "VOL" ? this.volume : this.squelch}`;
            }
            case "STS":
                return this.sts();
            case "PST":
                return this.sts().replace(/^STS/, "PST"); // measured: the reply carries the command's own name
            case "GST":
            case "GS2":
                return this.sts().replace(/^STS/, name) + ",,,";
            case "GSI":
                return this.gsi();
            case "MSI":
                return args.length ? "ERR" : this.msi();
            case "KEY": {
                if (args.length !== 2)
                    return "ERR";
                const [key = "", mode = "P"] = args;
                if (key.length !== 1)
                    return "KEY,ERR";
                this.press(key, mode);
                return "KEY,OK";
            }
            case "MNU": {
                if (args.length !== 2)
                    return "ERR";
                if (this.programMode)
                    return "MNU,NG";
                if (!this.menu.openMnu(args[0] ?? "TOP"))
                    this.menu.openMnu("TOP"); // an unknown id is accepted
                this.popup = null;
                this.knob = null;
                this.menuChanged();
                return "MNU,OK";
            }
            case "MSV": {
                if (args.length !== 2)
                    return "ERR";
                if (!inMenu)
                    return "MSV,NG";
                const value = args[1] ?? "";
                if (this.inServiceScreen() && /^\d+$/.test(value)) {
                    this.serviceMark = Number(value); // measured: MSV marks the row; the next E moves the cursor there
                    this.menuChanged();
                    return "MSV,OK";
                }
                if (this.menu.level?.input)
                    this.menu.setText(value.replaceAll("\t", ","));
                else if (/^\d+$/.test(value)) {
                    const entry = this.menu.level?.entries.find((e) => e.index === Number(value));
                    if (entry) {
                        const l = this.menu.level;
                        const cursor = l?.cursor ?? 0;
                        const result = this.menu.chooseIndex(Number(value));
                        if (result === "flipped" && l) {
                            l.cursor = cursor; // measured: MSV flips an On/Off row and leaves the cursor where it was
                            if (l.node.type === "instance-list" && l.node.instanceOf === "favorites-list")
                                this.setMonitor(entry.name, entry.value === "On");
                        }
                    }
                }
                this.menuChanged();
                return "MSV,OK";
            }
            case "MSB": {
                if (args.length !== 2)
                    return "ERR";
                if (!inMenu)
                    return "MSB,NG";
                const l = this.menu.level;
                if (args[1] === "RETURN_PREVOUS_MODE" || (l && (l.node.type === "info" || l.node.type === "prompt")))
                    this.menu.close();
                else
                    this.menu.back();
                this.menuChanged();
                return "MSB,OK";
            }
            case "JPM": {
                if (args.length !== 2)
                    return "ERR";
                this.menu.close();
                this.holds = { system: false, department: false, site: false, channel: false };
                this.touch();
                return "JPM,OK";
            }
            case "FQK":
            case "SQK":
            case "DQK": {
                if (inMenu || this.programMode)
                    return `${name},NG`; // measured: NG inside a menu and in program mode
                const prefix = name === "FQK" ? 0 : name === "SQK" ? 1 : 2;
                if (args.length === prefix) {
                    const states = Array.from({ length: 100 }, (_, i) => (name === "FQK" ? String(this.quickKeyState(String(i))) : "0"));
                    return [name, ...states].join(",");
                }
                if (args.length === prefix + 100) {
                    if (name === "FQK")
                        args.forEach((s, i) => {
                            if (s === "1" || s === "2") {
                                if (this.quickKeys.has(String(i)))
                                    this.quickKeys.set(String(i), s === "2" ? "on" : "off");
                            }
                        });
                    return `${name},OK`;
                }
                return "ERR";
            }
            case "SVC":
                if (this.programMode)
                    return "ERR"; // measured: SVC and LCR answer ERR in program mode
                if (inMenu)
                    return "SVC,ERR"; // measured: SVC,ERR inside any menu
                if (args.length === 0)
                    return ["SVC", ...this.services].join(",");
                if (args.length === 47) {
                    this.services = args.map((a) => (a === "1" ? "1" : "0"));
                    return "SVC,OK";
                }
                return "ERR";
            case "URC":
                if (args.length === 0)
                    return `URC,${this.recording ? 1 : 0}`;
                if (args.length === 1) {
                    this.recording = args[0] === "1";
                    return "URC,OK";
                }
                return "ERR";
            case "GLT": {
                if (args.length < 1 || args.length > 2)
                    return "ERR";
                const doc = this.glt(args[0] ?? "", args[1]);
                return doc ?? this.glt("FL", undefined); // an unknown kind answers the favorites list
            }
            case "HLD":
                if (args.length !== 3)
                    return "ERR";
                // as the soft keys do (RadioFreq's hold tiles send HLD; whether the radio flashes on HLD is open)
                if (args[0] === "SYS")
                    this.setHold("system", true);
                else if (args[0] === "DEPT")
                    this.setHold("department", true);
                else if (args[0] === "SITE")
                    this.setHold("site", true);
                else if (args[0] === "CFREQ" || args[0] === "TGID")
                    this.setHold("channel", true);
                else
                    this.touch();
                return "HLD,OK";
            case "NXT":
            case "PRV":
                if (args.length !== 4)
                    return "ERR";
                this.dir = name === "NXT" ? "Up" : "Down";
                this.step();
                this.touch();
                return `${name},OK`;
            case "AVD":
                return args.length === 4 ? "AVD,OK" : "ERR";
            case "QSH":
                if (args.length !== 1)
                    return "ERR";
                return inMenu ? "QSH,NG" : "QSH,OK";
            case "JNT":
                return args.length === 3 ? "JNT,OK" : "ERR";
            case "DTM": {
                if (args.length === 0) {
                    const d = new Date(this.clock());
                    const p = (n, w = 2) => String(n).padStart(w, "0");
                    return `DTM,1,${d.getFullYear()},${p(d.getMonth() + 1)},${p(d.getDate())},${p(d.getHours())},${p(d.getMinutes())},${p(d.getSeconds())},1`;
                }
                return args.length === 7 ? "DTM,OK" : "ERR";
            }
            case "LCR":
                if (this.programMode)
                    return "ERR";
                if (args.length === 0)
                    return "LCR,0.000000,0.000000,10.0";
                return args.length === 3 ? "LCR,OK" : "ERR";
            case "GCS":
                return "GCS,ERR";
            case "KAL":
                return null;
            case "PSI": {
                if (args.length === 0)
                    return `PSI,${this.pushMs}`;
                const ms = Number(args[0]);
                if (!Number.isInteger(ms) || ms < 0)
                    return "ERR";
                this.setPush(ms);
                return ms === 0 ? "PSI,OK" : null;
            }
            case "PWF":
                return "PWF,OK";
            case "POF":
                return "POF,OK";
            case "ALV":
                return "ALV,OK";
            case "PWR":
                return `PWR,${this.receiving ? "-101" : "-999"},${(this.at()?.channel?.frequency ?? "0").replace(".", "").padStart(8, "0")}`;
            case "GLG":
                if (args.length)
                    return "GLG,ERR"; // measured 2026-10-05: GLG, answers GLG,ERR
                return this.receiving ? `GLG,${this.at()?.channel?.frequency ?? ""},NFM,0,${this.at()?.system.name ?? ""},${this.at()?.department?.name ?? ""},${this.at()?.channel?.name ?? ""},1,0,,,NONE` : "GLG,,,,,,,,,,,,";
            case "PRG":
                if (inMenu)
                    return "PRG,NG";
                this.programMode = true;
                this.touch();
                return "PRG,OK";
            case "EPG":
                return "ERR";
            case "DIR":
            case "FPR":
            case "FRX":
            case "FTX":
                return `${name},NG`;
            case "MSM":
                return "MSM,OK";
            case "ESN":
                return `ESN,${"0".repeat(14)},000,1`; // the emulator has no serial number; the suffix is part of the one a radio shows
            case "AST":
                return args.length >= 1 ? (args[0] === "SYSTEM_STATUS" ? "AST,OK" : null) : "ERR";
            case "APR":
                return args.length === 1 ? "APR,OK" : "ERR";
            case "GWF":
                return args.length === 2 ? ["GWF", ...Array.from({ length: 240 }, () => Math.floor(this.random() * 256).toString(16).padStart(2, "0")), ""].join(",") : "ERR";
            case "GW2":
                return "GW2,ERR";
            default:
                return "ERR";
        }
    }
    /** Resets to the scenario's starting state; keeps nothing. */
    reset() {
        this.stop();
        this.menu.close();
        this.settings.clear();
        this.holds = { system: false, department: false, site: false, channel: false };
        this.popup = null;
        this.func = false;
        this.knob = null;
        this.programMode = false;
        this.wedged = false;
        this.quickKeyNav = null;
        this.loadingUntil = 0;
        this.pos = this.firstPosition();
        this.call = null;
        this.receiving = false;
        this.nextCallAt = this.clock() + this.idleGap();
        this.seedQuickKeySettings();
        this.volume = this.scenario.settings.volume;
        this.squelch = this.scenario.settings.squelch;
        this.lastGsiContext = null;
        this.lastMenuSnapshot = null;
        this.sweep();
        this.touch();
    }
    snapshot() {
        return structuredClone({ volume: this.volume, squelch: this.squelch, backlight: this.backlight, holds: this.holds, pos: this.pos, dir: this.dir, quickKeys: [...this.quickKeys], settings: [...this.settings], recording: this.recording, closeCall: this.closeCall, attenuator: this.attenuator, menuPath: this.menu.path() });
    }
    restore(state) {
        const s = state;
        this.volume = Number(s.volume);
        this.squelch = Number(s.squelch);
        this.backlight = Number(s.backlight);
        this.holds = { ...s.holds };
        this.pos = { ...s.pos };
        this.dir = s.dir;
        this.quickKeys = new Map(s.quickKeys);
        this.settings.clear();
        for (const [k, v] of s.settings)
            this.settings.set(k, v);
        this.recording = Boolean(s.recording);
        this.closeCall = String(s.closeCall);
        this.attenuator = Boolean(s.attenuator);
        this.touch();
    }
    /** Clears every timer. */
    stop() {
        for (const h of [this.popupHandle, this.funcHandle, this.knobHandle, this.sweepHandle, this.pushHandle, ...this.timersHeld])
            if (h)
                this.timers.clearTimeout(h);
        this.popupHandle = this.funcHandle = this.knobHandle = this.sweepHandle = this.pushHandle = null;
        this.pushMs = 0;
        this.timersHeld = [];
    }
}
//# sourceMappingURL=radio.js.map