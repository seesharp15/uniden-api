/**
 * Fault injection for any `RadioPort`: bytes dropped from what the radio sends, replies delayed, and
 * bytes the client did not ask for pushed in before or after a reply. Wraps a port (the emulator, a
 * scripted port, a real one) so the connection, the typed commands and the routines are tested under
 * a link that misbehaves the way serial links do. Pure Web Streams, so it runs in the browser, Node
 * and a worker.
 */
import { PortError } from "../errors.js";
import type { RadioPort, RadioPortInfo, RadioPortOpenOptions } from "../port.js";

export interface InjectedBytes {
  /** Matched against each inbound chunk as Latin-1 text. */
  when: RegExp;
  /** Latin-1 text pushed to the reader. */
  bytes: string;
  /** Before the matching chunk (default) or after it. */
  position?: "before" | "after";
  /** Only the first matching chunk (default: every one). */
  once?: boolean;
}

export interface FaultPlan {
  /**
   * Which inbound bytes to drop: called with the byte's index over everything the radio has sent since
   * the port opened, and the byte. True drops it.
   */
  dropBytes?: (index: number, byte: number) => boolean;
  /** How long each inbound chunk is held before the reader sees it, in milliseconds. */
  delayMs?: number | ((chunk: Uint8Array) => number);
  /** Bytes the radio never sent, placed around the chunks that match. */
  inject?: InjectedBytes[];
}

const latin1 = (text: string): Uint8Array => Uint8Array.from(text, (c) => c.charCodeAt(0) & 0xff);
const text = (bytes: Uint8Array): string => {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return s;
};
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** A port whose inbound stream is damaged on purpose; writes go through untouched. */
export class FaultyPort implements RadioPort {
  readonly inner: RadioPort;
  readonly plan: FaultPlan;
  /** How many inbound bytes were dropped since the port opened. */
  dropped = 0;
  /** How many injections were made since the port opened. */
  injected = 0;
  private readableStream: ReadableStream<Uint8Array> | null = null;
  private received = 0;
  private readonly spent = new Set<InjectedBytes>();

  constructor(inner: RadioPort, plan: FaultPlan) {
    this.inner = inner;
    this.plan = plan;
  }

  get readable(): ReadableStream<Uint8Array> | null {
    return this.readableStream;
  }

  get writable(): WritableStream<Uint8Array> | null {
    return this.inner.writable;
  }

  getInfo(): RadioPortInfo {
    return this.inner.getInfo?.() ?? {};
  }

  async open(options?: RadioPortOpenOptions): Promise<void> {
    await this.inner.open(options);
    const source = this.inner.readable;
    if (!source) throw new PortError("closed", "The wrapped port opened but has no readable stream.");
    this.received = 0;
    this.dropped = 0;
    this.injected = 0;
    this.spent.clear();
    this.readableStream = source.pipeThrough(
      new TransformStream<Uint8Array, Uint8Array>({
        transform: async (chunk, controller) => {
          const delay = typeof this.plan.delayMs === "function" ? this.plan.delayMs(chunk) : this.plan.delayMs ?? 0;
          if (delay > 0) await sleep(delay);
          const as = text(chunk);
          const matching = (this.plan.inject ?? []).filter((rule) => !this.spent.has(rule) && rule.when.test(as));
          for (const rule of matching) if (rule.once) this.spent.add(rule);
          for (const rule of matching) if ((rule.position ?? "before") === "before") this.push(controller, rule.bytes);
          const kept = this.plan.dropBytes ? this.drop(chunk) : chunk;
          if (kept.length) controller.enqueue(kept);
          for (const rule of matching) if (rule.position === "after") this.push(controller, rule.bytes);
        },
      }),
    );
  }

  private push(controller: TransformStreamDefaultController<Uint8Array>, bytes: string): void {
    controller.enqueue(latin1(bytes));
    this.injected++;
  }

  private drop(chunk: Uint8Array): Uint8Array {
    const drop = this.plan.dropBytes;
    if (!drop) return chunk;
    const kept: number[] = [];
    for (const b of chunk) {
      if (drop(this.received++, b)) this.dropped++;
      else kept.push(b);
    }
    return Uint8Array.from(kept);
  }

  async close(): Promise<void> {
    this.readableStream = null;
    await this.inner.close();
  }
}
