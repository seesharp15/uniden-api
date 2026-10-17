/**
 * Folds an AST analysis stream into the current state, frame by frame. Every XML analysis
 * arrives as `AST,<XML>,` and only the row element inside names the mode; ACTIVITY_LOG and
 * BAND_SCOPE arrive as text lines. A refusal arrives as a bare ERR or NG, so those belong to
 * the analysis too. Recording of sessions is separate (`AnalysisSessions`).
 */
import { decodeLatin1, isErrorFrame } from "./framing.js";
export const ANALYSIS_ELEMENTS = { CurrentActivity: "CURRENT_ACTIVITY", LcnMonitor: "LCN_MONITOR", LcnFinder: "LCN_FINDER" };
export const ANALYSIS_COMMANDS = ["AST", "ERR", "NG"];
const LOG_FIELDS = ["time", "data", "message"];
export class AnalysisState {
    logEntries;
    requested = null;
    mode = null;
    paused = false;
    frames = 0;
    dropped = 0;
    updated = null;
    records = [];
    condition = null;
    log = [];
    unreadable = null;
    unmatched = 0;
    lastFrame = null;
    error = null;
    leftAt = null;
    now;
    constructor(options = {}) {
        this.logEntries = options.logEntries ?? 200;
        this.now = options.now ?? (() => Date.now() / 1000);
    }
    /** Resets for a newly requested analysis. */
    begin(mode) {
        this.requested = mode;
        this.mode = null;
        this.paused = false;
        this.frames = 0;
        this.dropped = 0;
        this.updated = null;
        this.records = [];
        this.condition = null;
        this.log = [];
        this.unreadable = null;
        this.unmatched = 0;
        this.lastFrame = null;
        this.error = null;
        this.leftAt = null;
    }
    /** Frames before this belong to the analysis just left and do not count as live. */
    end() {
        this.requested = null;
        this.mode = null;
        this.paused = false;
        this.leftAt = this.now();
    }
    /** Whether frames are arriving, including from an analysis started elsewhere. */
    live(withinSeconds = 30) {
        if (!this.updated || (this.leftAt !== null && this.updated <= this.leftAt))
            return false;
        return this.now() - this.updated < withinSeconds && (this.frames > 0 || this.unmatched > 0);
    }
    /** Folds one frame in. Returns whether it belonged to an analysis and produced rows. */
    apply(frame) {
        if (!ANALYSIS_COMMANDS.includes(frame.command))
            return false;
        const fields = frame.fields;
        this.lastFrame = {
            command: frame.command,
            fields: [...fields],
            raw: decodeLatin1(frame.raw),
            elements: frame.xml ? [...new Set(frame.xml.children.map((c) => c.tag))].sort() : [],
        };
        if (isErrorFrame(frame)) {
            this.error = [frame.command, ...fields].join(",");
            this.unmatched++;
            this.updated = this.now();
            return true;
        }
        if (frame.xml) {
            const rows = [];
            let condition = null;
            for (const child of frame.xml.children) {
                if (child.attributes.Condition !== undefined && child.attributes.Freq === undefined) {
                    condition = child.attributes.Condition;
                    continue;
                }
                this.mode = ANALYSIS_ELEMENTS[child.tag] ?? this.mode;
                rows.push({ ...child.attributes });
            }
            this.records = rows;
            this.condition = condition;
        }
        else if (fields[0] === "ACTIVITY_LOG") {
            this.mode = "ACTIVITY_LOG";
            const values = fields.slice(1);
            const entry = { time: values[0], data: values[1], message: values[2], descriptions: values.slice(LOG_FIELDS.length) };
            this.log.push(entry);
            if (this.log.length > this.logEntries)
                this.log.shift();
        }
        else if (fields[0] === "BAND_SCOPE") {
            this.mode = "BAND_SCOPE";
            this.records = [{ Freq: fields[1] ?? "", RSSI: fields[2] ?? "" }];
        }
        else {
            // An acknowledgement, or a frame with no rule here: counted, not folded.
            this.unmatched++;
            this.updated = this.now();
            return false;
        }
        this.frames++;
        this.updated = this.now();
        return true;
    }
    toJSON(cadence = {}) {
        const mode = this.mode ?? this.requested;
        const external = this.requested === null && this.live();
        return {
            mode,
            requested: this.requested,
            external,
            running: this.requested !== null || external,
            paused: this.paused,
            frames: this.frames,
            dropped: this.dropped,
            updated: this.updated,
            records: this.records,
            condition: this.condition,
            log: [...this.log],
            unreadable: this.unreadable,
            unmatched: this.unmatched,
            last_frame: this.lastFrame,
            error: this.error,
            cadence_ms: mode ? (cadence[mode] ?? null) : null,
        };
    }
}
export class MemorySessionStore {
    sessions = new Map();
    limit;
    constructor(options = {}) {
        this.limit = options.limit ?? 50;
    }
    save(session) {
        this.sessions.set(session.id, structuredClone(session));
        while (this.sessions.size > this.limit) {
            const oldest = [...this.sessions.values()].sort((a, b) => a.started - b.started)[0];
            if (!oldest)
                break;
            this.sessions.delete(oldest.id);
        }
        return Promise.resolve();
    }
    list() {
        return Promise.resolve([...this.sessions.values()].sort((a, b) => b.started - a.started).map((s) => structuredClone(s)));
    }
    read(id) {
        const s = this.sessions.get(id);
        return Promise.resolve(s ? structuredClone(s) : null);
    }
    delete(id) {
        return Promise.resolve(this.sessions.delete(id));
    }
}
export function describeSession(session) {
    return {
        id: session.id,
        mode: session.mode,
        parameters: session.parameters,
        started: session.started,
        ended: session.ended,
        frames: session.frames,
        unmatched: session.unmatched,
        condition: session.condition,
        error: session.error,
        log_entries: session.log.length,
        snapshots: session.snapshots.length,
        stream_frames: session.stream.length,
        stream_recorded: Array.isArray(session.stream),
        unreadable: false,
        closed: session.ended !== null,
    };
}
/**
 * Recorded analysis sessions: `begin` opens one, `end` closes it; only the open session is
 * written, through the store, rate limited unless forced.
 */
export class AnalysisSessions {
    current = null;
    saved = 0;
    store;
    limits;
    now;
    constructor(store, options = {}) {
        this.store = store;
        this.limits = { snapshots: options.snapshots ?? 300, entries: options.entries ?? 5000, frames: options.frames ?? 1000 };
        this.now = options.now ?? (() => Date.now() / 1000);
    }
    begin(mode, parameters) {
        this.current = {
            id: Math.round(this.now() * 1000).toString(16),
            mode,
            parameters: parameters.map(String),
            stream: [],
            started: this.now(),
            ended: null,
            frames: 0,
            unmatched: 0,
            condition: null,
            error: null,
            log: [],
            snapshots: [],
        };
        return this.current;
    }
    /** Appends a snapshot of the folded rows, for replay. Over the limit, the middle is thinned. */
    observe(state) {
        const s = this.current;
        if (!s || !state.records.length)
            return;
        s.snapshots.push({ at: state.updated ?? this.now(), records: state.records });
        if (s.snapshots.length > this.limits.snapshots)
            s.snapshots.splice(Math.floor(s.snapshots.length / 2), 1);
    }
    /** Keeps the raw frame, folded or not. */
    capture(frame, state) {
        const s = this.current;
        if (!s)
            return;
        s.stream.push({ at: state?.updated ?? this.now(), command: frame.command, fields: [...frame.fields], raw: decodeLatin1(frame.raw) });
        if (s.stream.length > this.limits.frames)
            s.stream.splice(Math.floor(s.stream.length / 2), 1);
    }
    async update(state, options = {}) {
        const s = this.current;
        if (!s)
            return;
        s.frames = state.frames;
        s.unmatched = state.unmatched;
        s.condition = state.condition;
        s.error = state.error;
        s.mode = state.mode ?? s.mode;
        s.log = state.log.slice(-this.limits.entries);
        if (options.force || this.now() - this.saved > 2)
            await this.save();
    }
    async end() {
        if (!this.current)
            return;
        this.current.ended = this.now();
        await this.save();
        this.current = null;
    }
    status() {
        const s = this.current;
        return { recording: s !== null, id: s?.id ?? null, mode: s?.mode ?? null, started: s?.started ?? null, frames: s?.frames ?? 0 };
    }
    async save() {
        if (!this.current)
            return;
        this.saved = this.now();
        try {
            await this.store.save(this.current);
        }
        catch {
            /* a failed write must not interrupt the live view */
        }
    }
    /** Past recordings, excluding the one still being written, newest first. */
    async summaries() {
        const live = this.current?.id;
        return (await this.store.list()).filter((s) => s.id !== live).map(describeSession);
    }
    read(id) {
        return this.store.read(id);
    }
    delete(id) {
        return this.store.delete(id);
    }
}
//# sourceMappingURL=analysis.js.map