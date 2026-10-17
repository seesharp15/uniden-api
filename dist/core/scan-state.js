import { xmlChild } from "./xml.js";
const flag = (value) => (value === "On" ? true : value === "Off" ? false : null);
/** An empty attribute means absent: the radio reports unnamed objects with Name="". */
const nonEmpty = (value) => (value !== undefined && value !== "" ? value : null);
function ruleMatches(rule, screen, mode, root, held) {
    if (screen !== null && rule.screens?.includes(screen))
        return true;
    if (mode !== null && rule.modes?.includes(mode))
        return true;
    if (rule.elements?.some((tag) => xmlChild(root, tag) !== undefined))
        return true;
    if (rule.mode_contains !== undefined && (mode ?? "").toLowerCase().includes(rule.mode_contains))
        return true;
    return Boolean(rule.any_hold && held.length);
}
function classify(rules, mode, screen, root, names, channel, held) {
    for (const rule of rules.classify) {
        if (!ruleMatches(rule, screen, mode, root, held))
            continue;
        if (rule.state === "holding") {
            const what = { channel, site: names.site ?? null, department: names.department ?? null, system: names.system ?? null };
            const named = held.map((level) => (what[level] ? `${level} ${what[level]}` : level));
            return { state: "holding", reason: "Holding " + (named.length ? named.join(", ") : channel ?? names.site ?? names.system ?? "an object") };
        }
        if (rule.reason_takes_mode)
            return { state: rule.state, reason: `${rule.reason ?? ""} (${mode ?? screen ?? ""})` };
        return { state: rule.state, reason: rule.reason };
    }
    if (mode === null && screen === null)
        return { state: "unknown", reason: rules.unknownReason.nothing };
    return { state: "unknown", reason: rules.unknownReason.unrecognised.replace("{value!r}", `'${mode ?? screen ?? ""}'`) };
}
export function readScanState(snapshot, rules, options = {}) {
    const root = snapshot.root;
    const carried = options.carried ?? {};
    const noRssi = rules.noRssi ?? "--";
    let current;
    for (const tag of rules.channelTags) {
        current = xmlChild(root, tag);
        if (current)
            break;
    }
    const elements = {};
    const names = {};
    for (const [name, tag] of Object.entries(rules.retainedElements)) {
        const node = xmlChild(root, tag);
        elements[name] = node;
        names[name] = node ? nonEmpty(node.attributes.Name) : null;
    }
    const stale = [];
    for (const name of rules.retained) {
        const kept = carried[name];
        if (elements[name] === undefined && kept) {
            names[name] = kept;
            stale.push(name);
        }
    }
    const holds = {};
    for (const [name, node] of Object.entries(elements)) {
        if (name !== "favorites_list")
            holds[name] = node ? flag(node.attributes.Hold) : null;
    }
    holds.channel = current ? flag(current.attributes.Hold) : null;
    const channel = current ? nonEmpty(current.attributes.Name) ?? nonEmpty(current.attributes.TGID) : null;
    const siteFrequency = xmlChild(root, "SiteFrequency");
    const frequency = nonEmpty(current?.attributes.Freq) ?? nonEmpty(siteFrequency?.attributes.Freq);
    const held = rules.holdLevels.filter((level) => holds[level] === true);
    const { state, reason } = classify(rules, snapshot.mode, snapshot.screen, root, names, channel, held);
    const rssiText = snapshot.properties.Rssi ?? noRssi;
    const dbm = rssiText !== noRssi && rssiText !== "" && Number.isFinite(Number(rssiText)) ? Number(rssiText) : null;
    const signal = snapshot.properties.Sig;
    const position = [...Object.values(elements).map((n) => n?.attributes.Index ?? null), current?.attributes.Index ?? null, channel, frequency];
    return {
        state,
        scanning: state === rules.scanningState,
        reason,
        mode: snapshot.mode,
        screen: snapshot.screen,
        in_menu: state === "menu",
        holds,
        favorites_list: names.favorites_list ?? null,
        system: names.system ?? null,
        department: names.department ?? null,
        site: names.site ?? null,
        channel,
        frequency,
        stale,
        rssi: { dbm, text: rssiText },
        signal: /^-?\d+$/.test(signal ?? "") ? Number(signal) : null,
        function: flag(snapshot.properties.F),
        recording: flag(snapshot.properties.Rec),
        database_counter: snapshot.databaseCounter,
        at: snapshot.at / 1000,
        position,
    };
}
/** Sitting on one object: a channel hold or a hold mode. A system, department or site hold still sweeps. */
export function isParked(state) {
    return state.holds.channel === true || (state.mode ?? "").toLowerCase().includes(" hold");
}
/** Whether the radio is on a different object than in `other`. */
export function movedFrom(state, other) {
    return state.position.length > 0 && other.position.length > 0 && state.position.some((v, i) => v !== other.position[i]);
}
/**
 * Per-connection memory of names from earlier readings, discarded when the database generation
 * (DB_Counter) changes. An absent counter is not a new generation: the analyze screen reports
 * no MonitorList at all.
 */
export class ScanContext {
    rules;
    carried = {};
    counter = null;
    constructor(rules) {
        this.rules = rules;
    }
    read(snapshot) {
        const counter = snapshot.databaseCounter;
        if (counter !== null && counter !== this.counter) {
            if (this.counter !== null)
                this.carried = {};
            this.counter = counter;
        }
        const state = readScanState(snapshot, this.rules, { carried: this.carried });
        for (const name of this.rules.retained) {
            const value = state[name];
            if (typeof value === "string" && value && !state.stale.includes(name))
                this.carried[name] = value;
        }
        return state;
    }
    forget() {
        this.carried = {};
        this.counter = null;
    }
}
//# sourceMappingURL=scan-state.js.map