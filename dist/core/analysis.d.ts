/**
 * Folds an AST analysis stream into the current state, frame by frame. Every XML analysis
 * arrives as `AST,<XML>,` and only the row element inside names the mode; ACTIVITY_LOG and
 * BAND_SCOPE arrive as text lines. A refusal arrives as a bare ERR or NG, so those belong to
 * the analysis too. Recording of sessions is separate (`AnalysisSessions`).
 */
import { type Frame } from "./framing.js";
export declare const ANALYSIS_ELEMENTS: Record<string, string>;
export declare const ANALYSIS_COMMANDS: readonly string[];
export interface LogEntry {
    time: string | undefined;
    data: string | undefined;
    message: string | undefined;
    descriptions: string[];
}
export interface AnalysisView {
    mode: string | null;
    requested: string | null;
    /** Running without this consumer having started it (front panel or another client). */
    external: boolean;
    running: boolean;
    paused: boolean;
    frames: number;
    dropped: number;
    /** Seconds since the epoch of the last frame. */
    updated: number | null;
    records: Record<string, string>[];
    condition: string | null;
    log: LogEntry[];
    unreadable: string | null;
    unmatched: number;
    last_frame: {
        command: string;
        fields: string[];
        raw: string;
        elements: string[];
    } | null;
    error: string | null;
    cadence_ms: number | null;
}
export declare class AnalysisState {
    readonly logEntries: number;
    requested: string | null;
    mode: string | null;
    paused: boolean;
    frames: number;
    dropped: number;
    updated: number | null;
    records: Record<string, string>[];
    condition: string | null;
    log: LogEntry[];
    unreadable: string | null;
    unmatched: number;
    lastFrame: AnalysisView["last_frame"];
    error: string | null;
    leftAt: number | null;
    private readonly now;
    constructor(options?: {
        logEntries?: number;
        now?: () => number;
    });
    /** Resets for a newly requested analysis. */
    begin(mode: string): void;
    /** Frames before this belong to the analysis just left and do not count as live. */
    end(): void;
    /** Whether frames are arriving, including from an analysis started elsewhere. */
    live(withinSeconds?: number): boolean;
    /** Folds one frame in. Returns whether it belonged to an analysis and produced rows. */
    apply(frame: Frame): boolean;
    toJSON(cadence?: Record<string, number | null | undefined>): AnalysisView;
}
/** One recorded analysis, as stored and as served. */
export interface AnalysisSession {
    id: string;
    mode: string | null;
    parameters: string[];
    started: number;
    ended: number | null;
    frames: number;
    unmatched: number;
    condition: string | null;
    error: string | null;
    log: LogEntry[];
    snapshots: {
        at: number;
        records: Record<string, string>[];
    }[];
    /** Every frame kept, folded or not; thinned from the middle over the limit. */
    stream: ({
        at: number;
    } & Record<string, unknown>)[];
}
export interface SessionSummary {
    id: string;
    mode: string | null;
    parameters: string[];
    started: number;
    ended: number | null;
    frames: number;
    unmatched: number;
    condition: string | null;
    error: string | null;
    log_entries: number;
    snapshots: number;
    stream_frames: number;
    stream_recorded: boolean;
    unreadable: boolean;
    closed: boolean;
}
/** Where recorded sessions live. The HTTP layer talks only to this, so the store can be swapped. */
export interface SessionStore {
    save(session: AnalysisSession): Promise<void>;
    list(): Promise<AnalysisSession[]>;
    read(id: string): Promise<AnalysisSession | null>;
    delete(id: string): Promise<boolean>;
}
export declare class MemorySessionStore implements SessionStore {
    private readonly sessions;
    private readonly limit;
    constructor(options?: {
        limit?: number;
    });
    save(session: AnalysisSession): Promise<void>;
    list(): Promise<AnalysisSession[]>;
    read(id: string): Promise<AnalysisSession | null>;
    delete(id: string): Promise<boolean>;
}
export declare function describeSession(session: AnalysisSession): SessionSummary;
/**
 * Recorded analysis sessions: `begin` opens one, `end` closes it; only the open session is
 * written, through the store, rate limited unless forced.
 */
export declare class AnalysisSessions {
    current: AnalysisSession | null;
    private saved;
    private readonly store;
    private readonly limits;
    private readonly now;
    constructor(store: SessionStore, options?: {
        snapshots?: number;
        entries?: number;
        frames?: number;
        now?: () => number;
    });
    begin(mode: string | null, parameters: readonly (string | number)[]): AnalysisSession;
    /** Appends a snapshot of the folded rows, for replay. Over the limit, the middle is thinned. */
    observe(state: AnalysisState): void;
    /** Keeps the raw frame, folded or not. */
    capture(frame: Frame, state?: AnalysisState): void;
    update(state: AnalysisState, options?: {
        force?: boolean;
    }): Promise<void>;
    end(): Promise<void>;
    status(): {
        recording: boolean;
        id: string | null;
        mode: string | null;
        started: number | null;
        frames: number;
    };
    private save;
    /** Past recordings, excluding the one still being written, newest first. */
    summaries(): Promise<SessionSummary[]>;
    read(id: string): Promise<AnalysisSession | null>;
    delete(id: string): Promise<boolean>;
}
//# sourceMappingURL=analysis.d.ts.map