/**
 * Recorded sessions: every line a client sent and every byte the radio answered, in order, so a run
 * can be replayed without the radio and the client's command sequence checked byte for byte against
 * the recording. `RecordingPort` captures a session from any port; `SessionPort` replays one and
 * refuses the first line that differs from the recording.
 *
 * A session is line-based: each exchange is one command line (without its carriage return) and the
 * chunks the radio sent back, as Latin-1 text. Raw file transfers (FTX's bytes) are not sessions.
 */
import { PortError } from "../errors.js";
import type { RadioPort, RadioPortInfo, RadioPortOpenOptions } from "../port.js";

export interface SessionExchange {
  /** The line the client sent, without its carriage return. */
  sent: string;
  /** What the radio sent back, chunk by chunk, with its own terminators. */
  received: string[];
}

export interface Session {
  version: 1;
  description: string;
  /** Where it came from: a radio (model, firmware, date) or the emulator and the script that drove it. */
  source: string;
  model: string;
  firmware: string;
  exchanges: SessionExchange[];
}

export interface SessionMismatch {
  /** Which exchange (0-based) the client departed from the recording at. */
  at: number;
  expected: string;
  got: string;
}

const latin1 = (text: string): Uint8Array => Uint8Array.from(text, (c) => c.charCodeAt(0) & 0xff);
const text = (bytes: Uint8Array): string => {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return s;
};

/**
 * Replays a session. Each line written must equal the next recorded line byte for byte; the recorded
 * reply then follows. A line that differs, or one past the end of the recording, fails the write with
 * a `PortError` that names the exchange, so the connection closes at the first departure.
 */
export class SessionPort implements RadioPort {
  readonly session: Session;
  readonly mismatches: SessionMismatch[] = [];
  /** The next exchange expected. */
  cursor = 0;
  private opened = false;
  private carry = "";
  private readonly out = new TransformStream<Uint8Array, Uint8Array>();
  private readonly sink: WritableStreamDefaultWriter<Uint8Array>;
  private readonly writer: WritableStream<Uint8Array>;
  private chain: Promise<void> = Promise.resolve();

  constructor(session: Session) {
    this.session = session;
    this.sink = this.out.writable.getWriter();
    this.writer = new WritableStream<Uint8Array>({
      write: (chunk) => {
        this.onWrite(chunk);
      },
    });
  }

  /** Whether every recorded exchange has been replayed. */
  get finished(): boolean {
    return this.cursor === this.session.exchanges.length;
  }

  get readable(): ReadableStream<Uint8Array> | null {
    return this.opened ? this.out.readable : null;
  }

  get writable(): WritableStream<Uint8Array> | null {
    return this.opened ? this.writer : null;
  }

  getInfo(): RadioPortInfo {
    return { usbVendorId: 0x1965 };
  }

  open(_options?: RadioPortOpenOptions): Promise<void> {
    if (this.opened) return Promise.reject(new PortError("in-use", "The session port is already open."));
    this.opened = true;
    return Promise.resolve();
  }

  async close(): Promise<void> {
    if (!this.opened) return;
    this.opened = false;
    try {
      await this.sink.close();
    } catch {
      /* already closed */
    }
  }

  private onWrite(chunk: Uint8Array): void {
    let pending = this.carry + text(chunk);
    const lines = pending.split("\r");
    this.carry = lines.pop() ?? "";
    pending = "";
    for (const line of lines) {
      const expected = this.session.exchanges[this.cursor];
      if (!expected) {
        this.mismatches.push({ at: this.cursor, expected: "(end of the recording)", got: line });
        throw new PortError("io", `session replay: the client sent ${JSON.stringify(line)} after the recording's ${this.cursor} exchanges`);
      }
      if (line !== expected.sent) {
        this.mismatches.push({ at: this.cursor, expected: expected.sent, got: line });
        throw new PortError("io", `session replay: exchange ${this.cursor} expected ${JSON.stringify(expected.sent)}, the client sent ${JSON.stringify(line)}`);
      }
      this.cursor++;
      for (const reply of expected.received) {
        this.chain = this.chain.then(async () => {
          if (this.opened) await this.sink.write(latin1(reply));
        });
      }
    }
  }
}

/** Wraps a port and records every line written and every chunk read into a session. */
export class RecordingPort implements RadioPort {
  readonly inner: RadioPort;
  readonly exchanges: SessionExchange[] = [];
  private readableStream: ReadableStream<Uint8Array> | null = null;
  private writableStream: WritableStream<Uint8Array> | null = null;
  private carry = "";

  constructor(inner: RadioPort) {
    this.inner = inner;
  }

  get readable(): ReadableStream<Uint8Array> | null {
    return this.readableStream;
  }

  get writable(): WritableStream<Uint8Array> | null {
    return this.writableStream;
  }

  getInfo(): RadioPortInfo {
    return this.inner.getInfo?.() ?? {};
  }

  async open(options?: RadioPortOpenOptions): Promise<void> {
    await this.inner.open(options);
    const source = this.inner.readable;
    const sink = this.inner.writable;
    if (!source || !sink) throw new PortError("closed", "The wrapped port opened but has no streams.");
    const writer = sink.getWriter();
    this.readableStream = source.pipeThrough(
      new TransformStream<Uint8Array, Uint8Array>({
        transform: (chunk, controller) => {
          const last = this.exchanges[this.exchanges.length - 1];
          if (last) last.received.push(text(chunk));
          else this.exchanges.push({ sent: "", received: [text(chunk)] });
          controller.enqueue(chunk);
        },
      }),
    );
    this.writableStream = new WritableStream<Uint8Array>({
      write: async (chunk) => {
        const lines = (this.carry + text(chunk)).split("\r");
        this.carry = lines.pop() ?? "";
        for (const line of lines) this.exchanges.push({ sent: line, received: [] });
        await writer.write(chunk);
      },
      close: async () => {
        await writer.close();
      },
      abort: async (reason: unknown) => {
        await writer.abort(reason);
      },
    });
  }

  /** The session recorded so far. */
  session(meta: Pick<Session, "description" | "source" | "model" | "firmware">): Session {
    return { version: 1, ...meta, exchanges: this.exchanges.map((e) => ({ sent: e.sent, received: [...e.received] })) };
  }

  async close(): Promise<void> {
    this.readableStream = null;
    this.writableStream = null;
    await this.inner.close();
  }
}
