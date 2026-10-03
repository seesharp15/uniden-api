/**
 * Folds an AST analysis stream into the current state, frame by frame. Every XML analysis
 * arrives as `AST,<XML>,` and only the row element inside names the mode; ACTIVITY_LOG and
 * BAND_SCOPE arrive as text lines. A refusal arrives as a bare ERR or NG, so those belong to
 * the analysis too. Recording of sessions is separate (`AnalysisSessions`).
 */
import { decodeLatin1, isErrorFrame, type Frame } from "./framing.js";

export const ANALYSIS_ELEMENTS: Record<string, string> = { CurrentActivity: "CURRENT_ACTIVITY", LcnMonitor: "LCN_MONITOR", LcnFinder: "LCN_FINDER" };
export const ANALYSIS_COMMANDS: readonly string[] = ["AST", "ERR", "NG"];
const LOG_FIELDS = ["time", "data", "message"] as const;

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
  last_frame: { command: string; fields: string[]; raw: string; elements: string[] } | null;
  error: string | null;
  cadence_ms: number | null;
}

export class AnalysisState {
  readonly logEntries: number;
  requested: string | null = null;
  mode: string | null = null;
  paused = false;
  frames = 0;
  dropped = 0;
  updated: number | null = null;
  records: Record<string, string>[] = [];
  condition: string | null = null;
  log: LogEntry[] = [];
  unreadable: string | null = null;
  unmatched = 0;
  lastFrame: AnalysisView["last_frame"] = null;
  error: string | null = null;
  leftAt: number | null = null;
  private readonly now: () => number;

  constructor(options: { logEntries?: number; now?: () => number } = {}) {
    this.logEntries = options.logEntries ?? 200;
    this.now = options.now ?? (() => Date.now() / 1000);
  }

  /** Resets for a newly requested analysis. */
  begin(mode: string): void {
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
  end(): void {
    this.requested = null;
    this.mode = null;
    this.paused = false;
    this.leftAt = this.now();
  }

  /** Whether frames are arriving, including from an analysis started elsewhere. */
  live(withinSeconds = 30): boolean {
    if (!this.updated || (this.leftAt !== null && this.updated <= this.leftAt)) return false;
    return this.now() - this.updated < withinSeconds && (this.frames > 0 || this.unmatched > 0);
  }

  /** Folds one frame in. Returns whether it belonged to an analysis and produced rows. */
  apply(frame: Frame): boolean {
    if (!ANALYSIS_COMMANDS.includes(frame.command)) return false;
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
      const rows: Record<string, string>[] = [];
      let condition: string | null = null;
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
    } else if (fields[0] === "ACTIVITY_LOG") {
      this.mode = "ACTIVITY_LOG";
      const values = fields.slice(1);
      const entry: LogEntry = { time: values[0], data: values[1], message: values[2], descriptions: values.slice(LOG_FIELDS.length) };
      this.log.push(entry);
      if (this.log.length > this.logEntries) this.log.shift();
    } else if (fields[0] === "BAND_SCOPE") {
      this.mode = "BAND_SCOPE";
      this.records = [{ Freq: fields[1] ?? "", RSSI: fields[2] ?? "" }];
    } else {
      // An acknowledgement, or a frame with no rule here: counted, not folded.
      this.unmatched++;
      this.updated = this.now();
      return false;
    }
    this.frames++;
    this.updated = this.now();
    return true;
  }

  toJSON(cadence: Record<string, number | null | undefined> = {}): AnalysisView {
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
  snapshots: { at: number; records: Record<string, string>[] }[];
  /** Every frame kept, folded or not; thinned from the middle over the limit. */
  stream: ({ at: number } & Record<string, unknown>)[];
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

export class MemorySessionStore implements SessionStore {
  private readonly sessions = new Map<string, AnalysisSession>();
  private readonly limit: number;

  constructor(options: { limit?: number } = {}) {
    this.limit = options.limit ?? 50;
  }

  save(session: AnalysisSession): Promise<void> {
    this.sessions.set(session.id, structuredClone(session));
    while (this.sessions.size > this.limit) {
      const oldest = [...this.sessions.values()].sort((a, b) => a.started - b.started)[0];
      if (!oldest) break;
      this.sessions.delete(oldest.id);
    }
    return Promise.resolve();
  }

  list(): Promise<AnalysisSession[]> {
    return Promise.resolve([...this.sessions.values()].sort((a, b) => b.started - a.started).map((s) => structuredClone(s)));
  }

  read(id: string): Promise<AnalysisSession | null> {
    const s = this.sessions.get(id);
    return Promise.resolve(s ? structuredClone(s) : null);
  }

  delete(id: string): Promise<boolean> {
    return Promise.resolve(this.sessions.delete(id));
  }
}

export function describeSession(session: AnalysisSession): SessionSummary {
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
  current: AnalysisSession | null = null;
  private saved = 0;
  private readonly store: SessionStore;
  private readonly limits: { snapshots: number; entries: number; frames: number };
  private readonly now: () => number;

  constructor(store: SessionStore, options: { snapshots?: number; entries?: number; frames?: number; now?: () => number } = {}) {
    this.store = store;
    this.limits = { snapshots: options.snapshots ?? 300, entries: options.entries ?? 5000, frames: options.frames ?? 1000 };
    this.now = options.now ?? (() => Date.now() / 1000);
  }

  begin(mode: string | null, parameters: readonly (string | number)[]): AnalysisSession {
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
  observe(state: AnalysisState): void {
    const s = this.current;
    if (!s || !state.records.length) return;
    s.snapshots.push({ at: state.updated ?? this.now(), records: state.records });
    if (s.snapshots.length > this.limits.snapshots) s.snapshots.splice(Math.floor(s.snapshots.length / 2), 1);
  }

  /** Keeps the raw frame, folded or not. */
  capture(frame: Frame, state?: AnalysisState): void {
    const s = this.current;
    if (!s) return;
    s.stream.push({ at: state?.updated ?? this.now(), command: frame.command, fields: [...frame.fields], raw: decodeLatin1(frame.raw) });
    if (s.stream.length > this.limits.frames) s.stream.splice(Math.floor(s.stream.length / 2), 1);
  }

  async update(state: AnalysisState, options: { force?: boolean } = {}): Promise<void> {
    const s = this.current;
    if (!s) return;
    s.frames = state.frames;
    s.unmatched = state.unmatched;
    s.condition = state.condition;
    s.error = state.error;
    s.mode = state.mode ?? s.mode;
    s.log = state.log.slice(-this.limits.entries);
    if (options.force || this.now() - this.saved > 2) await this.save();
  }

  async end(): Promise<void> {
    if (!this.current) return;
    this.current.ended = this.now();
    await this.save();
    this.current = null;
  }

  status(): { recording: boolean; id: string | null; mode: string | null; started: number | null; frames: number } {
    const s = this.current;
    return { recording: s !== null, id: s?.id ?? null, mode: s?.mode ?? null, started: s?.started ?? null, frames: s?.frames ?? 0 };
  }

  private async save(): Promise<void> {
    if (!this.current) return;
    this.saved = this.now();
    try {
      await this.store.save(this.current);
    } catch {
      /* a failed write must not interrupt the live view */
    }
  }

  /** Past recordings, excluding the one still being written, newest first. */
  async summaries(): Promise<SessionSummary[]> {
    const live = this.current?.id;
    return (await this.store.list()).filter((s) => s.id !== live).map(describeSession);
  }

  read(id: string): Promise<AnalysisSession | null> {
    return this.store.read(id);
  }

  delete(id: string): Promise<boolean> {
    return this.store.delete(id);
  }
}
