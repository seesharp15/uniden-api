/**
 * In-memory ports for tests and for the emulator: a pair of `RadioPort`s wired back to back,
 * and a scripted port that answers each written line through a handler. Pure Web Streams, so
 * they run in the browser, Node and a worker.
 */
import { PortError } from "../errors.js";
import type { RadioPort, RadioPortInfo, RadioPortOpenOptions } from "../port.js";

interface Pipe {
  readable: ReadableStream<Uint8Array>;
  writable: WritableStream<Uint8Array>;
}

function pipe(): Pipe {
  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  return { readable, writable };
}

export class MemoryPort implements RadioPort {
  readonly name: string;
  private inbound: Pipe | null = null;
  private outbound: Pipe | null = null;
  private peer: MemoryPort | null = null;
  private opened = false;
  private readonly info: RadioPortInfo | undefined;

  constructor(name = "memory", info?: RadioPortInfo) {
    this.name = name;
    this.info = info;
  }

  /** Wires two ports so that what one writes the other reads. */
  static pair(nameA = "a", nameB = "b"): [MemoryPort, MemoryPort] {
    const a = new MemoryPort(nameA);
    const b = new MemoryPort(nameB);
    const ab = pipe();
    const ba = pipe();
    a.outbound = ab;
    b.inbound = ab;
    b.outbound = ba;
    a.inbound = ba;
    a.peer = b;
    b.peer = a;
    return [a, b];
  }

  get readable(): ReadableStream<Uint8Array> | null {
    return this.opened ? this.inbound?.readable ?? null : null;
  }

  get writable(): WritableStream<Uint8Array> | null {
    return this.opened ? this.outbound?.writable ?? null : null;
  }

  getInfo(): RadioPortInfo {
    return this.info ?? {};
  }

  open(_options?: RadioPortOpenOptions): Promise<void> {
    if (this.opened) return Promise.reject(new PortError("in-use", `${this.name} is already open`));
    if (!this.inbound || !this.outbound) return Promise.reject(new PortError("io", `${this.name} is not wired to a peer`));
    this.opened = true;
    return Promise.resolve();
  }

  async close(): Promise<void> {
    if (!this.opened) return;
    this.opened = false;
    // Closing our writable ends the peer's readable, as a device going away would.
    try {
      await this.outbound?.writable.close();
    } catch {
      /* already closed or locked by a writer that was released */
    }
    this.peer?.peerClosed();
  }

  private peerClosed(): void {
    // Nothing to do: the peer's writable close ends our readable.
  }
}

/**
 * A port that answers each line written to it. The handler receives the line without its
 * terminator (Latin-1 text) and returns the bytes to send back, or nothing. Replies are
 * delivered asynchronously, as a radio's would be.
 */
export interface ScriptedPortOptions {
  /** Called with each written line; return the reply bytes, or undefined for silence. */
  handler: (line: string) => Uint8Array | string | undefined | Promise<Uint8Array | string | undefined>;
  /** Milliseconds to wait before delivering a reply (default 0). */
  delayMs?: number;
}

export class ScriptedPort implements RadioPort {
  private opened = false;
  private readonly out = new TransformStream<Uint8Array, Uint8Array>();
  private readonly writer: WritableStream<Uint8Array>;
  private readonly sink: WritableStreamDefaultWriter<Uint8Array>;
  private carry = "";
  private chain: Promise<void> = Promise.resolve();
  readonly written: string[] = [];
  private readonly options: ScriptedPortOptions;

  constructor(options: ScriptedPortOptions) {
    this.options = options;
    this.sink = this.out.writable.getWriter();
    this.writer = new WritableStream<Uint8Array>({
      write: (chunk) => {
        this.onWrite(chunk);
      },
    });
  }

  get readable(): ReadableStream<Uint8Array> | null {
    return this.opened ? this.out.readable : null;
  }

  get writable(): WritableStream<Uint8Array> | null {
    return this.opened ? this.writer : null;
  }

  open(_options?: RadioPortOpenOptions): Promise<void> {
    if (this.opened) return Promise.reject(new PortError("in-use", "the scripted port is already open"));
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

  /** Pushes unsolicited bytes to the reader, as a push stream or a late reply would. */
  async emit(data: Uint8Array | string): Promise<void> {
    const bytes = typeof data === "string" ? latin1(data) : data;
    await this.sink.write(bytes);
  }

  /** The write completes at once, as a serial port's does; replies follow asynchronously, in order. */
  private onWrite(chunk: Uint8Array): void {
    let text = this.carry;
    for (const b of chunk) text += String.fromCharCode(b);
    const lines = text.split("\r");
    this.carry = lines.pop() ?? "";
    for (const line of lines) {
      this.written.push(line);
      this.chain = this.chain.then(() => this.answer(line)).catch(() => undefined);
    }
  }

  private async answer(line: string): Promise<void> {
    const reply = await this.options.handler(line);
    if (reply === undefined) return;
    const bytes = typeof reply === "string" ? latin1(reply) : reply;
    if (this.options.delayMs) await new Promise((r) => setTimeout(r, this.options.delayMs));
    if (this.opened) await this.sink.write(bytes);
  }
}

function latin1(text: string): Uint8Array {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i) & 0xff;
  return out;
}
