/**
 * One request in flight over one port.
 *
 * The radios carry no transaction ids: a reply is matched to its request by the command name,
 * replies arrive in order, and nothing distinguishes a late reply from the next one. So:
 *
 * - One request is in flight at a time; `transaction()` runs several with nothing interleaved.
 * - A timeout leaves the outcome unknown. By default it closes the connection and raises
 *   `CommandTimeout` with `outcome: "unknown"`. A request can ask `onTimeout: "abandon"` instead:
 *   the link stays up and the reply, if it ever comes, is discarded (a list load can take a
 *   minute or two).
 * - Nothing is ever retried automatically.
 * - Unsolicited frames (push streams, analysis documents, discarded late replies) go to the
 *   frame listeners.
 * - Paged replies (`GLT`) come back whole: every page's items under the first page's root, with
 *   the last page's footer.
 * - An unreadable frame fails only the pending request and is counted; the link stays up.
 *
 * Safety sits here too, below the typed commands, so the raw escape hatch obeys it: a
 * classifier says what effect a command has and whether it is on the deny list, and the
 * connection refuses accordingly (read-only mode refuses anything that is not read-only;
 * denied commands are refused unless the caller opts in).
 */
import { ArgumentError, CommandRefused, CommandTimeout, PortError, ProtocolError } from "./errors.js";
import { FrameDecoder, FrameError, encodeCommand, encodeLine, encodeTabCommand, isErrorFrame, replyClass, type Frame } from "./framing.js";
import type { RadioPort } from "./port.js";
import { DEFAULT_BAUD_RATE } from "./port.js";
import type { XmlNode } from "./xml.js";

export type EffectClass = "read-only" | "reversible" | "setting" | "destructive" | "hazardous";

/** What the connection asks about a command before sending it. */
export type CommandClassifier = (command: string, parameters: readonly string[]) => { effect?: EffectClass; denied?: boolean } | undefined;

export interface ConnectionOptions {
  /** Default reply timeout in milliseconds. RadioFreq uses 3000 over USB and 1000 in tests. */
  timeout?: number;
  baudRate?: number;
  /** Refuse every command whose effect is not `read-only` (unknown commands count as not read-only). */
  readOnly?: boolean;
  /** Send commands the classifier marks as denied (hazardous ones) anyway. Default false. */
  allowDenied?: boolean;
  /** Says what a command does. The typed command layer supplies one built from the data package. */
  classifier?: CommandClassifier;
  /** How long a discarded reply stays owed before the entry expires (default 180 s). */
  abandonWindowMs?: number;
  maxFrameBytes?: number;
}

export interface RequestOptions {
  /** Reply identifiers that satisfy this request (default: the command's own name). */
  expect?: string | readonly string[];
  /** Timeout for this request, milliseconds. */
  timeout?: number;
  /** False for commands that answer nothing (`KAL`, `PSI`, `PWF`): resolves to null once written. */
  response?: boolean;
  /** `"fail"` (default) closes the connection on timeout; `"abandon"` keeps it and discards the late reply. */
  onTimeout?: "fail" | "abandon";
  /** Opt in to a denied command for this one request. */
  allowDenied?: boolean;
}

export type FrameListener = (frame: Frame) => void;
export type CloseListener = (reason: Error | null) => void;

interface Pending {
  command: string;
  expected: readonly string[];
  settled: boolean;
  pages?: Frame[];
  resolve: (frame: Frame) => void;
  reject: (error: Error) => void;
  timer?: ReturnType<typeof setTimeout>;
}

/** Replies the radio sends as several XML documents back to back, each with a Footer EOT. */
export const PAGED: ReadonlySet<string> = new Set(["GLT"]);

export function isLastPage(frame: Frame): boolean {
  const footer = frame.xml?.children.find((c) => c.tag === "Footer");
  return footer?.attributes.EOT !== "0";
}

/** One reply from several pages: the first page's root, every page's items, the last footer. */
export function joinPages(pages: Frame[]): Frame {
  const first = pages[0];
  if (!first) throw new ProtocolError("no pages to join");
  if (pages.length === 1) return first;
  const root = first.xml;
  if (!root) return first;
  const items: XmlNode[] = [];
  for (const page of pages) for (const c of page.xml?.children ?? []) if (c.tag !== "Footer") items.push(c);
  const footer = pages[pages.length - 1]?.xml?.children.find((c) => c.tag === "Footer");
  const raw = new Uint8Array(pages.reduce((n, p) => n + p.raw.length, 0));
  let at = 0;
  for (const p of pages) {
    raw.set(p.raw, at);
    at += p.raw.length;
  }
  return { ...first, raw, xml: { ...root, attributes: { ...root.attributes }, children: footer ? [...items, footer] : items } };
}

export class Connection {
  readonly port: RadioPort;
  readonly timeout: number;
  readonly decoder: FrameDecoder;
  frameErrors = 0;
  lastFrameError: FrameError | null = null;
  /** Lines with no command name, dropped: torn halves and late tails, not unreadable replies. */
  fragments = 0;
  lastFragment: FrameError | null = null;
  /** Late replies discarded because their request had been abandoned. */
  abandonedReplies = 0;

  private readonly options: ConnectionOptions;
  private pending: Pending | null = null;
  private failure: Error | null = null;
  private closed = false;
  private opened = false;
  private queue: Promise<unknown> = Promise.resolve();
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private writer: WritableStreamDefaultWriter<Uint8Array> | null = null;
  private readonly frameListeners = new Set<FrameListener>();
  private readonly closeListeners = new Set<CloseListener>();
  private owed: { expected: readonly string[]; expires: number }[] = [];

  constructor(port: RadioPort, options: ConnectionOptions = {}) {
    this.port = port;
    this.options = options;
    this.timeout = options.timeout ?? 3000;
    if (!(this.timeout > 0)) throw new ArgumentError("Connection", "timeout must be positive");
    this.decoder = new FrameDecoder({ maxFrameBytes: options.maxFrameBytes ?? 4 * 1024 * 1024 });
  }

  get connected(): boolean {
    return this.opened && !this.closed && this.failure === null;
  }

  /** Why the connection is down, when it is. */
  get closeReason(): Error | null {
    return this.failure;
  }

  async open(): Promise<void> {
    if (this.opened) throw new PortError("in-use", "This connection is already open.");
    try {
      await this.port.open({ baudRate: this.options.baudRate ?? DEFAULT_BAUD_RATE });
    } catch (e) {
      throw e instanceof PortError ? e : new PortError("io", describeOpenFailure(e), { cause: e });
    }
    if (!this.port.readable || !this.port.writable) {
      throw new PortError("closed", "The port opened but has no streams.");
    }
    this.writer = this.port.writable.getWriter();
    this.reader = this.port.readable.getReader();
    this.opened = true;
    void this.readLoop();
  }

  /** Every unsolicited frame: push streams, analysis documents, discarded late replies. */
  addFrameListener(listener: FrameListener): () => void {
    this.frameListeners.add(listener);
    return () => {
      this.frameListeners.delete(listener);
    };
  }

  /** Notified once when the link closes, with the failure, or null for a clean close. */
  onClose(listener: CloseListener): () => void {
    this.closeListeners.add(listener);
    return () => {
      this.closeListeners.delete(listener);
    };
  }

  /** Runs `work` with nothing else interleaved on the wire. Use `send` inside it. */
  transaction<T>(work: () => T | Promise<T>): Promise<T> {
    const run = this.queue.then(() => {
      this.check();
      return work();
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  /** The next `length` bytes are one raw frame named `command` (FRX); see FrameDecoder.expectRaw. */
  expectRaw(command: string, length: number): void {
    this.decoder.expectRaw(command, length);
  }

  /** Frames named here that arrive with nothing waiting are kept for `receive`, not passed on as unsolicited. */
  private held: { expected: readonly string[]; frames: Frame[] } | null = null;

  /**
   * From now on, a frame named `expect` that arrives before `receive` waits for it is kept for it: the SUM
   * after a file can come in the same read as the file's last bytes. Inside a transaction.
   */
  holdFor(expect: string | string[]): void {
    this.held = { expected: Array.isArray(expect) ? expect : [expect], frames: [] };
  }

  /** Waits for a frame named `expect` without sending anything (the SUM after a file). Inside a transaction. */
  async receive(expect: string | string[], options: RequestOptions = {}): Promise<Frame> {
    const names = Array.isArray(expect) ? expect : [expect];
    const early = this.held?.frames.find((f) => names.includes(f.command));
    this.held = null;
    if (early) return early;
    return this.exchange(names[0] as string, new Uint8Array(0), { ...options, expect }) as Promise<Frame>;
  }

  /** Writes bytes as they are, with no terminator and no reply awaited (FTX's file). Inside a transaction. */
  async writeRaw(bytes: Uint8Array): Promise<void> {
    this.check();
    await this.write(bytes);
  }

  /** Sends one command and returns its reply. Serialized with every other request. */
  request(command: string, parameters: readonly (string | number)[] = [], options: RequestOptions = {}): Promise<Frame | null> {
    return this.transaction(() => this.send(command, parameters, options));
  }

  /** Sends one raw line (the console's escape hatch); the reply is matched by the line's first field. */
  requestLine(line: string, options: RequestOptions = {}): Promise<Frame | null> {
    return this.transaction(() => this.sendLine(line, options));
  }

  /** Sends a HomePatrol tab-layer command with its checksum. */
  requestTab(fields: readonly string[], options: RequestOptions = {}): Promise<Frame | null> {
    return this.transaction(() => {
      const name = fields[0] ?? "";
      this.guard(name, fields.slice(1), options);
      return this.exchange(name, encodeTabCommand(fields), options);
    });
  }

  /** Writes directly; the caller holds the transaction. */
  send(command: string, parameters: readonly (string | number)[] = [], options: RequestOptions = {}): Promise<Frame | null> {
    const params = parameters.map(String);
    this.guard(command, params, options);
    return this.exchange(command, encodeCommand(command, params), options);
  }

  sendLine(line: string, options: RequestOptions = {}): Promise<Frame | null> {
    // the name ends at a comma, or at a tab in a HomePatrol tab-layer frame (RMT\tEPG\t481)
    const [name = "", ...params] = line.split(/[,\t]/);
    this.guard(name, params, options);
    return this.exchange(name, encodeLine(line), options);
  }

  private guard(command: string, parameters: readonly string[], options: RequestOptions): void {
    const verdict = this.options.classifier?.(command, parameters);
    if (this.options.readOnly && verdict?.effect !== "read-only") {
      throw new ArgumentError(command, `refused: this connection is read-only and ${command} is ${verdict?.effect ?? "not known to be read-only"}`);
    }
    if (verdict?.denied && !(options.allowDenied ?? this.options.allowDenied)) {
      throw new ArgumentError(command, `refused: ${command} is on the deny list (it can drop the port, reboot, lock the radio or need a power cycle); pass allowDenied to send it anyway`);
    }
  }

  private async exchange(command: string, payload: Uint8Array, options: RequestOptions): Promise<Frame | null> {
    this.check();
    if (this.pending && !this.pending.settled) throw new ProtocolError(`a request (${this.pending.command}) is already in flight; use transaction()`);
    const wait = options.timeout ?? this.timeout;
    if (!(wait > 0)) throw new ArgumentError(command, "timeout must be positive");
    const expected = options.expect === undefined ? [command] : typeof options.expect === "string" ? [options.expect] : options.expect;
    if (options.response === false) {
      await this.write(payload);
      return null;
    }
    // The request is registered before the bytes go out, so a reply can never arrive unclaimed.
    let pending!: Pending;
    const answer = new Promise<Frame>((resolve, reject) => {
      pending = { command, expected, settled: false, resolve, reject };
      this.pending = pending;
      pending.timer = setTimeout(() => {
        if (pending.settled) return;
        pending.settled = true;
        if (options.onTimeout === "abandon") {
          this.abandon(expected);
          reject(new CommandTimeout(command, wait, false));
          return;
        }
        const failure = new CommandTimeout(command, wait, true);
        this.fail(failure);
        reject(failure);
      }, wait);
    });
    answer.catch(() => undefined); // settled below; no unhandled rejection while the write is in flight
    try {
      await this.write(payload);
    } catch (e) {
      pending.settled = true;
      clearTimeout(pending.timer);
      this.pending = null;
      throw e;
    }
    const frame = await answer.finally(() => {
      clearTimeout(pending.timer);
      if (this.pending === pending) this.pending = null;
    });
    if (isErrorFrame(frame)) {
      const cls = replyClass(frame);
      const reply = cls === "ERR" || cls === "CMD,ERR" ? "ERR" : "NG";
      const code = cls === "CMD,ERR" ? frame.fields[1] : undefined;
      throw new CommandRefused(command, reply, code, frame.command === "ERR" || frame.command === "NG" ? "bare reply" : undefined);
    }
    return frame;
  }

  private async write(payload: Uint8Array): Promise<void> {
    if (!payload.length) return;
    try {
      await this.writer?.write(payload);
    } catch (e) {
      const failure = new PortError("io", `Writing to the scanner failed: ${e instanceof Error ? e.message : String(e)}`, { cause: e });
      this.fail(failure);
      throw failure;
    }
  }

  private abandon(expected: readonly string[]): void {
    const now = Date.now();
    this.owed = this.owed.filter((o) => o.expires > now);
    this.owed.push({ expected, expires: now + (this.options.abandonWindowMs ?? 180_000) });
    if (this.owed.length > 16) this.owed.splice(0, this.owed.length - 16);
  }

  /** Swallows a late reply nobody waits for. Must run before matching the pending request. */
  private discard(frame: Frame): boolean {
    const now = Date.now();
    for (let i = 0; i < this.owed.length; i++) {
      const o = this.owed[i] as { expected: readonly string[]; expires: number };
      if (o.expires > now && o.expected.includes(frame.command)) {
        this.owed.splice(i, 1);
        this.abandonedReplies++;
        return true;
      }
    }
    return false;
  }

  private deliver(frames: Frame[]): void {
    for (const frame of frames) {
      const pending = this.pending;
      const matches = pending && !pending.settled && (pending.expected.includes(frame.command) || frame.command === "ERR" || frame.command === "NG");
      // A reply owed to an abandoned request is discarded only when nothing waits for that
      // command now: an abandoned request may never be answered at all (a silent radio), and
      // eating the next request's reply would fail every request after it. When one is
      // pending, the reply answers it; the owed entry stays for a late one that comes alone.
      if (this.owed.length && !matches && this.discard(frame)) {
        for (const l of this.frameListeners) l(frame);
        continue;
      }
      if (pending && matches) {
        if (PAGED.has(frame.command) && frame.xml) {
          (pending.pages ??= []).push(frame);
          if (!isLastPage(frame)) continue;
          pending.settled = true;
          pending.resolve(joinPages(pending.pages));
          continue;
        }
        pending.settled = true;
        pending.resolve(frame);
      } else if (this.held?.expected.includes(frame.command)) {
        this.held.frames.push(frame);
      } else {
        for (const l of this.frameListeners) l(frame);
      }
    }
  }

  private async readLoop(): Promise<void> {
    const reader = this.reader;
    if (!reader) return;
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        if (!value.length) continue;
        let result;
        try {
          result = this.decoder.feed(value);
        } catch (e) {
          if (e instanceof FrameError) {
            this.report(e);
            continue;
          }
          throw e;
        }
        this.deliver(result.frames);
        for (const err of result.errors) this.report(err);
      }
      if (!this.closed) this.fail(new PortError("unplugged", "The scanner closed the connection or was unplugged."));
    } catch (e) {
      if (!this.closed) this.fail(e instanceof PortError || e instanceof ProtocolError ? e : new PortError("io", `Reading from the scanner failed: ${(e as Error).message}`, { cause: e }));
    }
  }

  private report(error: FrameError): void {
    // A fragment is no request's reply: between AUF blocks the SDS100's status push and an AUF DATA reply
    // can tear into each other (measured 2026-10-06), and the torn block is asked for again (NAK).
    if (error.fragment) {
      this.fragments++;
      this.lastFragment = error;
      return;
    }
    this.frameErrors++;
    this.lastFrameError = error;
    const pending = this.pending;
    if (pending && !pending.settled) {
      pending.settled = true;
      pending.reject(error);
    }
  }

  private check(): void {
    if (this.failure) throw this.failure;
    if (this.closed || !this.opened) throw new PortError("closed", "The scanner connection is not open.");
  }

  private fail(error: Error): void {
    this.failure ??= error;
    const pending = this.pending;
    if (pending && !pending.settled) {
      pending.settled = true;
      pending.reject(error);
    }
    void this.close();
  }

  async close(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    const pending = this.pending;
    if (pending && !pending.settled) {
      pending.settled = true;
      pending.reject(this.failure ?? new PortError("closed", "The connection was closed."));
    }
    try {
      await this.reader?.cancel();
    } catch {
      /* already done */
    }
    try {
      this.reader?.releaseLock();
    } catch {
      /* already released */
    }
    try {
      await this.writer?.close();
    } catch {
      /* already closed */
    }
    try {
      this.writer?.releaseLock();
    } catch {
      /* already released */
    }
    try {
      await this.port.close();
    } catch {
      /* the port may already be gone */
    }
    for (const l of this.closeListeners) l(this.failure);
  }
}

function describeOpenFailure(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/in use|busy|EBUSY|locked/i.test(msg)) return "Another program is using the scanner's port. Close it and try again.";
  if (/denied|permission|EACCES/i.test(msg)) return "Permission to open the scanner's port was denied.";
  if (/not found|ENOENT|no such/i.test(msg)) return "The scanner's port was not found. Is it plugged in and in Serial Port mode?";
  return `Opening the scanner's port failed: ${msg}`;
}
