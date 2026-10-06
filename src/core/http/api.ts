/**
 * The HTTP API as one handler table, served two ways: inside a page as a function
 * `call(method, path, body)` over Web Serial, and from Node as a server. Same paths, bodies,
 * replies and errors on both. The paths and shapes are the ones RadioFreq calls today, plus the
 * routes only the retired Python service had.
 *
 * Errors are `APIError`s carrying an HTTP status and a JSON body `{ error, message, ... }`:
 * 404 no route, 422 a refused argument, 409 the radio refused or a handle went stale,
 * 502 an unreadable reply, 503 the connection is down, 504 a timeout (outcome unknown).
 */
import { AnalysisSessions, AnalysisState, MemorySessionStore, type SessionStore } from "../analysis.js";
import { CommandTimeout, CommandRefused, APIError, ArgumentError, PortError, ProtocolError } from "../errors.js";
import { FrameError, decodeLatin1, isErrorFrame, type Frame } from "../framing.js";
import { enterProgramMode, leaveProgramMode, listCardFolder, readCardFile, writeCardFile } from "../card.js";
import { applyHold, audioFeedState, monitorLists, peekRecording, pullRecording, resumeScan, setAudioFeed, setListMonitor, skipRecording, type HoldKind, type MonitorOutcome } from "../routines.js";
import type { Scanner } from "../scanner.js";
import type { Snapshot } from "../snapshot.js";
import type { XmlNode } from "../xml.js";

export type Method = "GET" | "PUT" | "POST" | "DELETE";
export type RouteEffect = "read-only" | "reversible" | "setting" | "destructive" | "hazardous";

export interface RouteContext {
  params: Record<string, string>;
  body: Record<string, unknown>;
  query: URLSearchParams;
}

export interface Route {
  method: Method;
  path: string;
  tag: string;
  summary: string;
  /** The worst effect of the commands this route sends. */
  effect: RouteEffect;
  /** For the OpenAPI document: body fields and their meaning. */
  body?: Record<string, string>;
  queryParams?: Record<string, string>;
  handler: (ctx: RouteContext) => Promise<unknown>;
}

export interface ApiOptions {
  /** Where recorded analyses go; default in memory. */
  sessions?: SessionStore;
  /** Fills in /health: how the radio is attached and where. */
  transport?: string;
  port?: string | null;
  demo?: boolean;
  /** Called by POST /v1/connection/reconnect; absent means the owner must reopen. */
  reconnect?: () => Promise<unknown>;
  now?: () => number;
}

export interface WireReply {
  command: string;
  fields: string[];
  xml: XmlNode | null;
  binary_base64: string | null;
  raw_base64: string;
  is_error: boolean;
}

export interface ToggleJob {
  id: string;
  index: string;
  name: string;
  wanted: boolean;
  status: "running" | "done" | "timeout" | "failed";
  enabled: boolean | null;
  changed: boolean | null;
  confirmed: boolean;
  reconciled: boolean;
  message: string | null;
  started: number;
  finished: number | null;
  elapsed: number;
}

function base64(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

/** A frame as the API serves it. */
export function frameToJson(frame: Frame): WireReply {
  return {
    command: frame.command,
    fields: [...frame.fields],
    xml: frame.xml ?? null,
    binary_base64: frame.binary ? base64(frame.binary) : null,
    raw_base64: base64(frame.raw),
    is_error: isErrorFrame(frame),
  };
}

function snapshotToJson(s: Snapshot) {
  return { mode: s.mode, screen: s.screen, properties: s.properties, database_counter: s.databaseCounter, response: frameToJson(s.frame) };
}

const TRUE = new Set(["1", "on", "t", "true", "y", "yes"]);
const FALSE = new Set(["0", "off", "f", "false", "n", "no"]);

/** Text for a scalar body value; objects are refused rather than stringified as [object Object]. */
function scalar(value: unknown, name: string): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") return String(value);
  throw new APIError(422, { error: "ValidationError", message: `${name} must be a string, number or boolean` }, `${name} must be a string, number or boolean`);
}

function bool(value: unknown, name: string, fallback?: boolean): boolean {
  if (value === undefined || value === null) {
    if (fallback !== undefined) return fallback;
    throw new APIError(422, { error: "ValidationError", message: `${name} is required` }, `${name} is required`);
  }
  if (typeof value === "boolean") return value;
  const v = scalar(value, name).toLowerCase();
  if (TRUE.has(v)) return true;
  if (FALSE.has(v)) return false;
  throw new APIError(422, { error: "ValidationError", message: `${name} must be a boolean` }, `${name} must be a boolean`);
}

function num(value: unknown, name: string, fallback?: number): number {
  if (value === undefined || value === null || value === "") {
    if (fallback !== undefined) return fallback;
    throw new APIError(422, { error: "ValidationError", message: `${name} is required` }, `${name} is required`);
  }
  const n = Number(value);
  if (!Number.isFinite(n)) throw new APIError(422, { error: "ValidationError", message: `${name} must be a number` }, `${name} must be a number`);
  return n;
}

function str(value: unknown, name: string, fallback?: string): string {
  if (value === undefined || value === null) {
    if (fallback !== undefined) return fallback;
    throw new APIError(422, { error: "ValidationError", message: `${name} is required` }, `${name} is required`);
  }
  return scalar(value, name);
}

function target(body: Record<string, unknown>) {
  const t: { kind: string; index?: string | number; parent?: string | number; databaseCounter?: number | null } = { kind: str(body.kind, "kind") };
  if (body.index !== undefined && body.index !== null) t.index = body.index as string | number;
  if (body.parent !== undefined && body.parent !== null) t.parent = body.parent as string | number;
  if (body.database_counter !== undefined) t.databaseCounter = body.database_counter === null ? null : num(body.database_counter, "database_counter");
  return t;
}

export function toApiError(error: unknown): APIError {
  if (error instanceof APIError) return error;
  if (error instanceof CommandRefused) return new APIError(409, { error: "CommandRefused", message: error.message, reply: error.reply, code: error.code ?? null }, error.message);
  if (error instanceof CommandTimeout) return new APIError(504, { error: "CommandTimeout", message: error.message, outcome: "unknown", connection_closed: error.connectionClosed }, error.message);
  if (error instanceof ArgumentError) return new APIError(422, { error: "ArgumentError", message: error.message, command: error.command }, error.message);
  if (error instanceof FrameError) return new APIError(502, { error: "FrameError", message: error.message }, error.message);
  if (error instanceof ProtocolError) return new APIError(502, { error: "ProtocolError", message: error.message }, error.message);
  if (error instanceof PortError) return new APIError(503, { error: "PortError", message: error.userMessage, kind: error.kind }, error.userMessage);
  const message = error instanceof Error ? error.message : String(error);
  return new APIError(500, { error: "InternalError", message }, message);
}

export interface Api {
  routes: Route[];
  /** Serves one request. Rejects with an APIError. */
  call(method: Method, path: string, body?: unknown): Promise<unknown>;
  /** Every unsolicited frame, for SSE and in-page listeners. Returns an unsubscribe function. */
  onFrame(listener: (frame: Frame) => void): () => void;
  /** Stops background work (toggle jobs are left to finish; the analysis recording is closed). */
  close(): Promise<void>;
}

/** Builds the handler table over a Scanner. */
export function createApi(scanner: Scanner, options: ApiOptions = {}): Api {
  const now = options.now ?? (() => Date.now() / 1000);
  const conn = scanner.connection;
  const analysis = new AnalysisState({ now });
  const sessions = new AnalysisSessions(options.sessions ?? new MemorySessionStore(), { now });
  const cadence: Record<string, number | null | undefined> = Object.fromEntries(scanner.data.enums.analysisModes.map((m) => [m.value, m.cadenceMs ?? null]));
  let identity: { model: string | null; firmware: string | null } = { model: scanner.modelHint, firmware: null };
  // Set when the operator stops recording mid-analysis, so a frame does not reopen a session.
  let declined = false;

  // Analysis frames fold as they arrive, so a page can poll rather than stream.
  const stopListening = conn.addFrameListener((frame) => {
    if (!["AST", "ERR", "NG"].includes(frame.command)) return;
    try {
      const matched = analysis.apply(frame);
      if (!sessions.current && !declined && analysis.live()) {
        sessions.begin(analysis.mode ?? analysis.requested, []);
        sessions.observe(analysis);
      }
      sessions.capture(frame, analysis);
      if (matched) sessions.observe(analysis);
      void sessions.update(analysis);
    } catch (e) {
      analysis.unreadable = e instanceof Error ? e.message : String(e);
    }
  });
  const STALE_SECONDS = 60;
  const closeIfQuiet = async () => {
    if (!sessions.current || !analysis.updated) return;
    if (now() - analysis.updated < STALE_SECONDS) return;
    await sessions.update(analysis, { force: true });
    await sessions.end();
    declined = false;
  };
  const closeAnalysis = async () => {
    await sessions.update(analysis, { force: true });
    await sessions.end();
    analysis.end();
    declined = false;
  };

  // A list load can take a minute or more, so a toggle runs as a background job.
  const jobs = new Map<string, ToggleJob>();
  // one recording is pulled at a time: two pulls at once would interleave on the radio's one feed
  let feed: Promise<unknown> = Promise.resolve(null);
  const onFeed = <T>(work: () => Promise<T>): Promise<T> => {
    const next = feed.catch(() => null).then(work);
    feed = next;
    return next;
  };
  const pullNext = () => onFeed(() => pullRecording(scanner));

  const jobView = (j: ToggleJob): ToggleJob => ({ ...j, elapsed: Math.round(((j.finished ?? now()) - j.started) * 1000) / 1000 });

  // a pushed reading may answer several requests: it is folded once
  let folded: { snapshot: Snapshot; state: ReturnType<Scanner["fold"]> } | null = null;
  const withState = async () => {
    const snapshot = await scanner.reading();
    if (folded?.snapshot !== snapshot) folded = { snapshot, state: scanner.fold(snapshot) };
    return { ...snapshotToJson(snapshot), scanner_state: folded.state, pushed: snapshot === scanner.pushedSnapshot() };
  };
  const health = () => ({
    connected: conn.connected,
    reconnect_available: Boolean(options.reconnect),
    transport: options.transport ?? "unknown",
    port: options.port ?? null,
    model: identity.model,
    firmware: identity.firmware,
    demo: options.demo ?? false,
    error: conn.closeReason?.message ?? null,
  });

  const routes: Route[] = [
    { method: "GET", path: "/health", tag: "Connection", summary: "Whether the service has the radio, and how.", effect: "read-only", handler: () => Promise.resolve(health()) },
    {
      method: "POST", path: "/v1/connection/reconnect", tag: "Connection", summary: "Reopen the port. No command is replayed.", effect: "read-only",
      handler: async () => {
        if (!options.reconnect) throw new APIError(409, { error: "Embedded", message: "This connection must be reopened by its owner." });
        await closeAnalysis();
        await options.reconnect();
        return health();
      },
    },
    { method: "POST", path: "/v1/keep-alive", tag: "Connection", summary: "Send KAL; nothing is awaited.", effect: "reversible", handler: async () => ({ sent: true, acknowledged: false, ...(await scanner.keepAlive(), {}) }) },
    { method: "GET", path: "/v1/commands", tag: "Reference", summary: "Every command the data package knows.", effect: "read-only", handler: () => Promise.resolve(scanner.data.commands) },
    { method: "GET", path: "/v1/service-types", tag: "Reference", summary: "The 47 service slots in SVC order.", effect: "read-only", handler: () => Promise.resolve(scanner.data.enums.serviceTypes.map((s) => ({ id: s.id, name: s.name }))) },
    {
      method: "GET", path: "/v1/identity", tag: "Status", summary: "MDL and VER.", effect: "read-only",
      handler: async () => {
        const value = await scanner.identity();
        identity = value;
        return value;
      },
    },
    {
      method: "GET", path: "/v1/status", tag: "Status", summary: "One GSI reading with the folded scan state.", effect: "read-only",
      handler: async () => ({ ...(await withState()), frame_errors: conn.frameErrors, last_frame_error: conn.lastFrameError?.message ?? null, fragments: conn.fragments, last_fragment: conn.lastFragment?.message ?? null }),
    },
    {
      method: "PUT", path: "/v1/push", tag: "Status", summary: "Has the radio push its state every interval_ms (PSI); 0 stops. While pushes arrive, /v1/status answers from the newest one.", effect: "reversible", body: { interval_ms: "integer, 0 to 60000" },
      handler: async ({ body }) => {
        await scanner.push(num(body.interval_ms, "interval_ms"));
        return { interval_ms: scanner.pushing };
      },
    },
    { method: "GET", path: "/v1/scanner-state", tag: "Status", summary: "The folded scan state alone.", effect: "read-only", handler: async () => (await withState()).scanner_state },
    {
      method: "GET", path: "/v1/display", tag: "Status", summary: "STS, or GST with waterfall=true.", effect: "read-only", queryParams: { waterfall: "boolean" },
      handler: async ({ query }) => {
        const d = await scanner.display({ waterfall: bool(query.get("waterfall"), "waterfall", false) });
        return { form: d.form, lines: d.lines, extra: d.extra, tail: d.tail, response: frameToJson(d.frame) };
      },
    },
    { method: "GET", path: "/v1/charge", tag: "Status", summary: "GCS charge status (refused by the SDS100).", effect: "read-only", handler: async () => { const c = await scanner.chargeStatus(); return { status: c.status, millivolts: c.millivolts, percent: c.percent, milliamps: c.milliamps, celsius: c.celsius, response: frameToJson(c.frame) }; } },
    { method: "GET", path: "/v1/volume", tag: "Controls", summary: "VOL.", effect: "read-only", handler: async () => ({ level: await scanner.level("VOL") }) },
    { method: "PUT", path: "/v1/volume", tag: "Controls", summary: "Set VOL.", effect: "setting", body: { level: "integer" }, handler: async ({ body }) => frameToJson(await scanner.setLevel("VOL", num(body.level, "level"))) },
    { method: "GET", path: "/v1/squelch", tag: "Controls", summary: "SQL.", effect: "read-only", handler: async () => ({ level: await scanner.level("SQL") }) },
    { method: "PUT", path: "/v1/squelch", tag: "Controls", summary: "Set SQL.", effect: "setting", body: { level: "integer" }, handler: async ({ body }) => frameToJson(await scanner.setLevel("SQL", num(body.level, "level"))) },
    { method: "POST", path: "/v1/keys", tag: "Controls", summary: "Press a key.", effect: "reversible", body: { key: "key code", mode: "P (default), L, H or R" }, handler: async ({ body }) => frameToJson(await scanner.press(str(body.key, "key"), str(body.mode, "mode", "P"))) },
    { method: "POST", path: "/v1/tune", tag: "Controls", summary: "Quick-search hold at a frequency in MHz.", effect: "reversible", body: { mhz: "number or string" }, handler: async ({ body }) => frameToJson(await scanner.tune(str(body.mhz, "mhz"))) },
    { method: "PUT", path: "/v1/tune", tag: "Controls", summary: "As POST /v1/tune.", effect: "reversible", body: { mhz: "number or string" }, handler: async ({ body }) => frameToJson(await scanner.tune(str(body.mhz, "mhz"))) },
    { method: "POST", path: "/v1/scan", tag: "Controls", summary: "Scan from the top (JPM SCN_MODE).", effect: "reversible", handler: async () => frameToJson(await scanner.scan()) },
    {
      method: "POST", path: "/v1/scan/resume", tag: "Controls", summary: "Return to scanning from a menu, hold, replay or analysis, one layer at a time.", effect: "reversible", body: { timeout: "seconds, default 8" },
      handler: async ({ body }) => {
        const result = await resumeScan(scanner, { timeout: num(body.timeout, "timeout", 8) * 1000 });
        if (result.steps.some((s) => s.includes("analysis"))) await closeAnalysis();
        return { changed: result.changed, confirmed: result.confirmed, steps: result.steps, elapsed: Math.round(result.elapsed) / 1000, state: result.state };
      },
    },
    { method: "POST", path: "/v1/mode", tag: "Controls", summary: "JPM to a mode.", effect: "reversible", body: { mode: "JPM mode", index: "index or name" }, handler: async ({ body }) => frameToJson(await scanner.jump(str(body.mode, "mode"), (body.index as string | number | undefined) ?? "")) },
    { method: "POST", path: "/v1/tags", tag: "Controls", summary: "JNT to number tags.", effect: "reversible", body: { favorites: "0-99", system: "0-99", channel: "0-999" }, handler: async ({ body }) => frameToJson(await scanner.jumpTag(num(body.favorites, "favorites"), num(body.system, "system"), num(body.channel, "channel"))) },
    { method: "POST", path: "/v1/power-off", tag: "Controls", summary: "POF; the connection closes.", effect: "hazardous", handler: async () => frameToJson(await scanner.powerOff({ allowDenied: true })) },
    { method: "GET", path: "/v1/lists/:kind", tag: "Objects", summary: "GLT, every page joined.", effect: "read-only", queryParams: { parent: "parent index where the kind needs one" }, handler: async ({ params, query }) => scanner.listItems(params.kind as string, query.get("parent")) },
    { method: "GET", path: "/v1/monitor-lists", tag: "Objects", summary: "The Select Lists to Monitor menu; enters and leaves the menu.", effect: "reversible", handler: () => monitorLists(scanner) },
    {
      method: "PUT", path: "/v1/monitor-lists/:index", tag: "Objects", summary: "Switch a favorites list on or off as a background job (202). Poll the job until its status leaves running.", effect: "setting", body: { enabled: "boolean", timeout: "seconds, default 90", reconcile: "seconds, default 20" },
      handler: async ({ params, body }) => {
        const index = params.index as string;
        const wanted = bool(body.enabled, "enabled");
        // A job already switching this list is answered without touching the radio: reading the
        // menu now would open and close it under the job's feet.
        for (const j of jobs.values()) {
          if (j.index === index && j.status === "running") {
            if (j.wanted !== wanted) throw new APIError(409, { error: "ToggleInFlight", message: `That list is already being switched ${j.wanted ? "on" : "off"}. Wait for that to settle before switching it the other way.` });
            return jobView(j);
          }
        }
        const entries = await monitorLists(scanner);
        const entry = entries.find((e) => e.index === index);
        if (!entry) throw new APIError(422, { error: "ValidationError", message: `The monitor menu has no list with index ${index}` });
        const t = now();
        if (entry.enabled === wanted) {
          return { id: Math.round(t * 1000).toString(16), index, name: entry.name, wanted, status: "done", enabled: entry.enabled, changed: false, confirmed: true, reconciled: false, message: null, started: t, finished: t, elapsed: 0 } satisfies ToggleJob;
        }
        const job: ToggleJob = { id: Math.round(t * 1000).toString(16), index, name: entry.name, wanted, status: "running", enabled: null, changed: null, confirmed: false, reconciled: false, message: null, started: t, finished: null, elapsed: 0 };
        jobs.set(job.id, job);
        for (const old of [...jobs.values()].filter((j) => j.status !== "running").sort((a, b) => a.started - b.started).slice(0, -16)) jobs.delete(old.id);
        void setListMonitor(scanner, index, wanted, { timeout: num(body.timeout, "timeout", 90) * 1000, reconcile: num(body.reconcile, "reconcile", 20) * 1000, observe: (p) => Object.assign(job, p) })
          .then((outcome: MonitorOutcome) => {
            const settled = outcome.enabled !== null;
            Object.assign(job, { status: settled ? "done" : "timeout", enabled: outcome.enabled, changed: outcome.changed, confirmed: outcome.confirmed, reconciled: outcome.reconciled, name: outcome.name || job.name, message: outcome.message ?? (settled ? null : "The radio has not reported this list either way. It may still be working: read it again, or open the monitor list."), finished: now() });
          })
          .catch((e: unknown) => {
            Object.assign(job, { status: "failed", message: e instanceof Error ? `${e.name}: ${e.message}` : String(e), finished: now() });
          });
        return jobView(job);
      },
    },
    { method: "GET", path: "/v1/monitor-lists/jobs", tag: "Objects", summary: "Scan list toggles this service has run, newest first.", effect: "read-only", handler: () => Promise.resolve([...jobs.values()].sort((a, b) => b.started - a.started).map(jobView)) },
    {
      method: "GET", path: "/v1/monitor-lists/jobs/:id", tag: "Objects", summary: "One toggle job.", effect: "read-only",
      handler: ({ params }) => {
        const j = jobs.get(params.id as string);
        if (!j) throw new APIError(404, { error: "NotFound", message: `No scan list toggle ${params.id ?? ""}` });
        return Promise.resolve(jobView(j));
      },
    },
    { method: "POST", path: "/v1/hold", tag: "Objects", summary: "HLD a target.", effect: "reversible", body: { kind: "target kind", index: "index", parent: "parent index", database_counter: "generation check" }, handler: async ({ body }) => frameToJson(await scanner.hold(target(body))) },
    {
      method: "PUT", path: "/v1/holds/:kind", tag: "Controls", summary: "Set or release the current system, department, site or channel hold and report what the radio confirmed.", effect: "reversible", body: { enabled: "boolean", timeout: "seconds, default 3" },
      handler: async ({ params, body }) => {
        const kind = params.kind as HoldKind;
        if (!["system", "department", "site", "channel"].includes(kind)) throw new APIError(422, { error: "ValidationError", message: "kind must be system, department, site or channel" });
        const r = await applyHold(scanner, kind, bool(body.enabled, "enabled"), { timeout: num(body.timeout, "timeout", 3) * 1000 });
        return { scanner_state: r.state, hold_confirmed: r.confirmed, hold_state: r.observed, hold_changed: r.changed, hold_waited: Math.round(r.waited) / 1000 };
      },
    },
    { method: "POST", path: "/v1/move", tag: "Objects", summary: "NXT or PRV on a target.", effect: "reversible", body: { kind: "target kind", index: "index", parent: "parent", direction: "next or previous", count: "1-8" }, handler: async ({ body }) => frameToJson(await scanner.move(target(body), (body.direction as "next" | "previous" | undefined) ?? "next", num(body.count, "count", 1))) },
    { method: "POST", path: "/v1/avoid", tag: "Objects", summary: "AVD a target.", effect: "setting", body: { kind: "target kind", index: "index", parent: "parent", status: "1 permanent, 2 temporary (default), 3 stop" }, handler: async ({ body }) => frameToJson(await scanner.avoid(target(body), num(body.status, "status", 2))) },
    {
      method: "GET", path: "/v1/quick-keys", tag: "Filters", summary: "FQK, SQK or DQK states.", effect: "read-only", queryParams: { favorites: "favorites quick key for SQK/DQK", system: "system quick key for DQK" },
      handler: async ({ query }) => ({ states: await scanner.getQuickKeys({ favorites: query.has("favorites") ? num(query.get("favorites"), "favorites") : null, system: query.has("system") ? num(query.get("system"), "system") : null }) }),
    },
    { method: "PUT", path: "/v1/quick-keys", tag: "Filters", summary: "Write 100 states.", effect: "setting", body: { states: "100 values of 0, 1 or 2", favorites: "scope", system: "scope" }, handler: async ({ body }) => frameToJson(await scanner.setQuickKeys((body.states as number[] | undefined) ?? [], { favorites: (body.favorites as number | null | undefined) ?? null, system: (body.system as number | null | undefined) ?? null })) },
    { method: "PUT", path: "/v1/quick-keys/:key", tag: "Filters", summary: "Set one quick key, others unchanged.", effect: "setting", body: { enabled: "boolean", favorites: "scope", system: "scope" }, handler: async ({ params, body }) => frameToJson(await scanner.setQuickKey(num(params.key, "key"), bool(body.enabled, "enabled"), { favorites: (body.favorites as number | null | undefined) ?? null, system: (body.system as number | null | undefined) ?? null })) },
    { method: "GET", path: "/v1/services", tag: "Filters", summary: "SVC flags by slot id.", effect: "read-only", handler: () => scanner.getServices() },
    { method: "PUT", path: "/v1/services", tag: "Filters", summary: "Write all 47 flags.", effect: "setting", body: { states: "47 booleans" }, handler: async ({ body }) => frameToJson(await scanner.setServices((body.states as (boolean | 0 | 1)[] | undefined) ?? [])) },
    { method: "PUT", path: "/v1/services/:service", tag: "Filters", summary: "Set one slot by id or name.", effect: "setting", body: { enabled: "boolean" }, handler: async ({ params, body }) => frameToJson(await scanner.setService(params.service as string, bool(body.enabled, "enabled"))) },
    { method: "GET", path: "/v1/clock", tag: "Settings", summary: "DTM.", effect: "read-only", handler: async () => { const c = await scanner.getClock(); return { local_datetime: `${c.year}-${String(c.month).padStart(2, "0")}-${String(c.day).padStart(2, "0")}T${String(c.hour).padStart(2, "0")}:${String(c.minute).padStart(2, "0")}:${String(c.second).padStart(2, "0")}`, daylight_saving: c.daylightSaving, rtc_ok: c.rtcOk, response: frameToJson(c.frame) }; } },
    {
      method: "PUT", path: "/v1/clock", tag: "Settings", summary: "Set DTM from a local ISO datetime.", effect: "setting", body: { local_datetime: "YYYY-MM-DDTHH:MM:SS", daylight_saving: "the DST flag as the radio takes it" },
      handler: async ({ body }) => {
        const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(str(body.local_datetime, "local_datetime"));
        if (!m) throw new APIError(422, { error: "ValidationError", message: "local_datetime must be YYYY-MM-DDTHH:MM:SS" });
        // The seconds group is optional, so its capture is undefined at run time whatever the array type says.
        const [year, month, day, hour, minute, second] = m.slice(1).map((x: string | undefined) => Number(x ?? "0")) as [number, number, number, number, number, number];
        return frameToJson(await scanner.setClock({ year, month, day, hour, minute, second }, str(body.daylight_saving, "daylight_saving")));
      },
    },
    { method: "GET", path: "/v1/location", tag: "Settings", summary: "LCR.", effect: "read-only", handler: async () => { const l = await scanner.getLocation(); return { latitude: l.latitude, longitude: l.longitude, range: l.range, response: frameToJson(l.frame) }; } },
    { method: "PUT", path: "/v1/location", tag: "Settings", summary: "Set LCR.", effect: "setting", body: { latitude: "degrees", longitude: "degrees", range: "the radio's units" }, handler: async ({ body }) => frameToJson(await scanner.setLocation(str(body.latitude, "latitude"), str(body.longitude, "longitude"), str(body.range, "range"))) },
    { method: "GET", path: "/v1/recording", tag: "Recording", summary: "URC state.", effect: "read-only", handler: async () => ({ enabled: await scanner.isRecording() }) },
    { method: "PUT", path: "/v1/recording", tag: "Recording", summary: "Start or stop recording.", effect: "setting", body: { enabled: "boolean" }, handler: async ({ body }) => frameToJson(await scanner.record(bool(body.enabled, "enabled"))) },
    { method: "POST", path: "/v1/menu/open", tag: "Menus", summary: "MNU an entry point.", effect: "reversible", body: { menu: "MNU id, default TOP", index: "index where needed" }, handler: async ({ body }) => frameToJson(await scanner.openMenu(str(body.menu, "menu", "TOP"), (body.index as string | number | undefined) ?? "")) },
    { method: "GET", path: "/v1/menu", tag: "Menus", summary: "MSI, every page joined. Note: reading advances the radio's page cursor.", effect: "reversible", handler: () => scanner.menu() },
    { method: "POST", path: "/v1/menu/read", tag: "Menus", summary: "As GET /v1/menu, as a POST because it moves the radio's page cursor.", effect: "reversible", handler: () => scanner.menu() },
    {
      method: "PUT", path: "/v1/menu/value", tag: "Menus", summary: "MSV: choose an item, take a value or enter text. A timeout abandons the reply the radio withholds while it loads.", effect: "setting", body: { value: "index, value or text", reserved: "first field, default empty", timeout: "seconds; when set the reply is abandoned on timeout" },
      handler: async ({ body }) => {
        const t = body.timeout === undefined || body.timeout === null ? undefined : num(body.timeout, "timeout") * 1000;
        return frameToJson(await scanner.setMenuValue(str(body.value, "value"), { reserved: str(body.reserved, "reserved", ""), ...(t ? { timeout: t, onTimeout: "abandon" as const } : {}) }));
      },
    },
    {
      method: "POST", path: "/v1/menu/back", tag: "Menus", summary: "MSB: up one level, or out with exit_menu.", effect: "reversible", body: { exit_menu: "boolean", reserved: "first field", timeout: "seconds; abandons on timeout" },
      handler: async ({ body }) => {
        const t = body.timeout === undefined || body.timeout === null ? undefined : num(body.timeout, "timeout") * 1000;
        return frameToJson(await scanner.menuBack({ exitMenu: bool(body.exit_menu, "exit_menu", false), reserved: str(body.reserved, "reserved", ""), ...(t ? { timeout: t, onTimeout: "abandon" as const } : {}) }));
      },
    },
    { method: "POST", path: "/v1/push", tag: "Streams", summary: "PSI with the given parameters; nothing awaited.", effect: "reversible", body: { parameters: "the PSI fields" }, handler: async ({ body }) => { await scanner.configurePush(...((body.parameters as (string | number)[] | undefined) ?? [])); return { sent: true, acknowledged: false }; } },
    { method: "GET", path: "/v1/audio-feed", tag: "Streams", summary: "Whether the HomePatrol audio feed (AUF) is on.", effect: "read-only", handler: async () => ({ on: await audioFeedState(scanner) }) },
    {
      method: "PUT", path: "/v1/audio-feed", tag: "Streams", summary: "Turns the audio feed (AUF STS) on or off. While it is on the radio's Replay and User Rec are off.", effect: "setting", body: { on: "boolean" },
      handler: async ({ body }) => {
        const on = bool(body.on, "on");
        await setAudioFeed(scanner, on);
        return { on };
      },
    },
    {
      method: "POST", path: "/v1/audio-feed/next", tag: "Streams", summary: "The next recording through the audio feed, as a base64 WAV; recording is null when none is waiting. The radio deletes each recording once it is sent.", effect: "destructive",
      handler: async () => {
        const r = await pullNext();
        return { recording: r ? { name: r.name, size: r.size, date: r.date, wav_base64: base64(r.wav) } : null };
      },
    },
    { method: "GET", path: "/v1/audio-feed/peek", tag: "Streams", summary: "The next recording waiting (name, size, date by the radio's clock) without taking it; null when none. The radio hands them out oldest first.", effect: "read-only", handler: async () => ({ recording: await onFeed(() => peekRecording(scanner)) }) },
    { method: "POST", path: "/v1/audio-feed/skip", tag: "Streams", summary: "Drops the next recording without sending it (INFO CAN); says which, or null when none was waiting. With before (yyyyMMddHHmmss, the radio's clock), only one recorded before then.", effect: "destructive", body: { before: "optional yyyyMMddHHmmss" }, handler: async ({ body }) => ({ skipped: await onFeed(() => skipRecording(scanner, typeof body?.before === "string" ? { before: body.before } : {})) }) },
    { method: "POST", path: "/v1/card/program-mode", tag: "Card", summary: "Stops the status push and enters program mode (PRG), where the card's files can be read and written. Only MSM leaves it, with a reboot.", effect: "hazardous", handler: async () => (await enterProgramMode(scanner), { program_mode: true }) },
    { method: "GET", path: "/v1/card/folder", tag: "Card", summary: "DIR in program mode: a folder's files and folders.", effect: "read-only", queryParams: { path: "e.g. /BCDx36HP/favorites_lists" }, handler: async ({ query }) => (await listCardFolder(scanner, str(query.get("path"), "path"))).map((e) => ({ name: e.name, is_dir: e.isDir, date: e.date, size: e.size })) },
    {
      method: "GET", path: "/v1/card/file", tag: "Card", summary: "FPR and FRX in program mode: one file, base64, with the radio's checksum checked.", effect: "read-only", queryParams: { path: "the file" },
      handler: async ({ query }) => {
        const path = str(query.get("path"), "path");
        const f = await readCardFile(scanner, path);
        return { path, size: f.data.length, data_base64: base64(f.data), sum: f.sum, sum_ok: f.sumOk };
      },
    },
    {
      method: "PUT", path: "/v1/card/file", tag: "Card", summary: "FTX in program mode: writes (or replaces) one file, in paced pieces, checked against the radio's checksum.", effect: "destructive", body: { path: "the file", data_base64: "its bytes" },
      handler: async ({ body }) => {
        const path = str(body.path, "path");
        const bytes = Uint8Array.from(atob(str(body.data_base64, "data_base64")), (c) => c.charCodeAt(0));
        const r = await writeCardFile(scanner, path, bytes);
        return { path, size: bytes.length, sum: r.sum };
      },
    },
    { method: "POST", path: "/v1/card/leave", tag: "Card", summary: "MSM,<seconds>: the radio saves its state, shows Mass Storage and reboots back to Serial mode by itself; the port drops meanwhile.", effect: "hazardous", body: { seconds: "default 1" }, handler: async ({ body }) => (await leaveProgramMode(scanner, body.seconds === undefined ? 1 : num(body.seconds, "seconds")), { sent: true }) },
    { method: "POST", path: "/v1/waterfall/push", tag: "Streams", summary: "PWF.", effect: "reversible", body: { on_off: "ON or OFF", fft_type: "default 1" }, handler: async ({ body }) => { await scanner.configureWaterfallPush(str(body.on_off, "on_off"), (body.fft_type as string | number | undefined) ?? 1); return { sent: true, acknowledged: false }; } },
    { method: "POST", path: "/v1/waterfall/read", tag: "Streams", summary: "GWF: one 240-value frame.", effect: "read-only", body: { on_off: "ON", fft_type: "1" }, handler: async ({ body }) => frameToJson(await scanner.waterfall(str(body.on_off, "on_off", "ON"), (body.fft_type as string | number | undefined) ?? 1)) },
    { method: "POST", path: "/v1/waterfall/binary", tag: "Streams", summary: "GW2: a binary frame read by length.", effect: "read-only", body: { parameters: "default [1, ON]", payload_bytes: "default 240" }, handler: async ({ body }) => frameToJson(await scanner.waterfallBinary((body.parameters as (string | number)[] | undefined) ?? [1, "ON"], body.payload_bytes ? { payloadBytes: num(body.payload_bytes, "payload_bytes") } : {})) },
    {
      method: "POST", path: "/v1/analysis/start", tag: "Analysis", summary: "AST: start an analysis; it is recorded from its first frame.", effect: "reversible", body: { mode: "analysis mode", parameters: "per mode", allow_removed: "send a mode marked removed on this model" },
      handler: async ({ body }) => {
        if (sessions.current) await closeAnalysis();
        const mode = str(body.mode, "mode");
        const parameters = (body.parameters as (string | number)[] | undefined) ?? [];
        analysis.begin(mode);
        sessions.begin(mode, parameters);
        declined = false;
        try {
          const reply = await scanner.startAnalysis(mode, parameters, { allowRemoved: bool(body.allow_removed, "allow_removed", false) });
          return reply ? frameToJson(reply) : { sent: true, acknowledged: false };
        } catch (e) {
          analysis.end();
          await sessions.end();
          throw e;
        }
      },
    },
    { method: "GET", path: "/v1/analysis/recording", tag: "Analysis", summary: "Whether an analysis is being recorded. Reading never starts one.", effect: "read-only", handler: () => Promise.resolve(sessions.status()) },
    {
      method: "POST", path: "/v1/analysis/recording", tag: "Analysis", summary: "Stop the open recording, or start one for an analysis running without one.", effect: "read-only", body: { enabled: "boolean" },
      handler: async ({ body }) => {
        if (!bool(body.enabled, "enabled")) {
          declined = true;
          await sessions.end();
          return sessions.status();
        }
        declined = false;
        if (!sessions.current) {
          if (!analysis.toJSON(cadence).running) throw new APIError(409, { error: "NothingToRecord", message: "No analysis is running, so there is nothing to record." });
          sessions.begin(analysis.mode ?? analysis.requested, []);
          sessions.observe(analysis);
          await sessions.update(analysis, { force: true });
        }
        return sessions.status();
      },
    },
    { method: "POST", path: "/v1/analysis/toggle-pause", tag: "Analysis", summary: "APR: toggles; never retried.", effect: "reversible", body: { mode: "analysis mode" }, handler: async ({ body }) => { const r = frameToJson(await scanner.toggleAnalysisPause(str(body.mode, "mode"))); analysis.paused = !analysis.paused; return r; } },
    { method: "POST", path: "/v1/analysis/leave", tag: "Analysis", summary: "Soft key 1 leaves the analysis; the radio resumes scanning.", effect: "reversible", handler: async () => { const r = frameToJson(await scanner.leaveAnalysis()); await closeAnalysis(); return r; } },
    { method: "GET", path: "/v1/analysis/sessions", tag: "Analysis", summary: "Recorded analyses, newest first; the one still running is never listed.", effect: "read-only", handler: () => sessions.summaries() },
    {
      method: "GET", path: "/v1/analysis/sessions/:id", tag: "Analysis", summary: "One recorded analysis.", effect: "read-only",
      handler: async ({ params }) => {
        const found = await sessions.read(params.id as string);
        if (!found) throw new APIError(404, { error: "NotFound", message: `No recorded analysis ${params.id ?? ""}` });
        return found;
      },
    },
    { method: "DELETE", path: "/v1/analysis/sessions/:id", tag: "Analysis", summary: "Delete a recorded analysis.", effect: "read-only", handler: async ({ params }) => ({ sent: await sessions.delete(params.id as string), acknowledged: true }) },
    { method: "GET", path: "/v1/analysis/state", tag: "Analysis", summary: "The running analysis folded into rows; kept says whether it is being recorded.", effect: "read-only", handler: async () => { await closeIfQuiet(); await sessions.update(analysis); return { ...analysis.toJSON(cadence), kept: sessions.current !== null }; } },
    {
      method: "POST", path: "/v1/command", tag: "Advanced", summary: "Any command, raw. Nothing is retried; the deny list applies unless allow_denied. With line, that one line is sent as written (a tab-layer frame, say) and its reply is matched by its first field.", effect: "hazardous", body: { command: "name", parameters: "fields", line: "a raw line to send instead", expect: "reply name(s)", timeout: "seconds", response: "false for no reply", on_timeout: "fail or abandon", allow_denied: "boolean" },
      handler: async ({ body }) => {
        const name = str(body.command, "command");
        const parameters = (body.parameters as (string | number)[] | undefined) ?? [];
        const opts: Parameters<Scanner["command"]>[2] = {};
        if (body.expect !== undefined && body.expect !== null) opts.expect = body.expect as string | string[];
        if (body.timeout !== undefined && body.timeout !== null) opts.timeout = num(body.timeout, "timeout") * 1000;
        if (body.response === false) opts.response = false;
        if (body.on_timeout === "abandon") opts.onTimeout = "abandon";
        if (body.allow_denied !== undefined) opts.allowDenied = bool(body.allow_denied, "allow_denied");
        const reply = body.line !== undefined && body.line !== null ? await conn.requestLine(str(body.line, "line"), opts) : await conn.request(name, parameters, opts);
        if (body.line === undefined || body.line === null) scanner.followRawPush(name, parameters);
        return reply ? frameToJson(reply) : { sent: true, acknowledged: false };
      },
    },
  ];

  const compiled = routes.map((r) => ({ route: r, parts: r.path.split("/").filter(Boolean) }));

  async function call(method: Method, path: string, body?: unknown): Promise<unknown> {
    const [pathname = "", search = ""] = path.split("?");
    const parts = pathname.split("/").filter(Boolean);
    const query = new URLSearchParams(search);
    let pathMatched = false;
    for (const { route, parts: spec } of compiled) {
      if (spec.length !== parts.length) continue;
      const params: Record<string, string> = {};
      let ok = true;
      for (let i = 0; i < spec.length; i++) {
        const s = spec[i] as string;
        const p = parts[i] as string;
        if (s.startsWith(":")) params[s.slice(1)] = decodeURIComponent(p);
        else if (s !== p) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      pathMatched = true;
      if (route.method !== method) continue;
      const bodyObject = body !== null && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
      try {
        return await route.handler({ params, body: bodyObject, query });
      } catch (e) {
        throw toApiError(e);
      }
    }
    if (pathMatched) throw new APIError(405, { error: "MethodNotAllowed", message: `${method} is not allowed on ${pathname}` });
    throw new APIError(404, { error: "NotFound", message: `No route for ${method} ${pathname}` });
  }

  return {
    routes,
    call,
    onFrame: (listener) => conn.addFrameListener(listener),
    close: async () => {
      stopListening();
      await closeAnalysis();
    },
  };
}

/** The raw text of a frame, for logs. */
export function frameText(frame: Frame): string {
  return decodeLatin1(frame.raw);
}
