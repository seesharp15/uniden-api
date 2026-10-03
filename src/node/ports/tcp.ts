/**
 * A TCP adapter: a transparent serial bridge (a `socat` or `ser2net` endpoint, or the emulator
 * served over TCP) as a `RadioPort`. Bytes pass through unchanged in both directions.
 */
import { connect, type Socket } from "node:net";
import { Readable, Writable } from "node:stream";
import { PortError } from "../../core/errors.js";
import type { RadioPort, RadioPortOpenOptions } from "../../core/port.js";

export interface TcpPortOptions {
  host: string;
  port: number;
  /** Milliseconds to wait for the connection; default 5000. */
  connectTimeoutMs?: number;
}

export class TcpPort implements RadioPort {
  readonly options: TcpPortOptions;
  private socket: Socket | null = null;
  private readableStream: ReadableStream<Uint8Array> | null = null;
  private writableStream: WritableStream<Uint8Array> | null = null;

  constructor(options: TcpPortOptions) {
    this.options = options;
  }

  get readable(): ReadableStream<Uint8Array> | null {
    return this.readableStream;
  }

  get writable(): WritableStream<Uint8Array> | null {
    return this.writableStream;
  }

  async open(_options: RadioPortOpenOptions = {}): Promise<void> {
    if (this.socket) throw new PortError("in-use", "This TCP port is already open.");
    const { host, port } = this.options;
    const socket = await new Promise<Socket>((resolve, reject) => {
      const s = connect({ host, port });
      const timer = setTimeout(() => {
        s.destroy();
        reject(new PortError("io", `Connecting to ${host}:${port} timed out.`));
      }, this.options.connectTimeoutMs ?? 5000);
      s.once("connect", () => {
        clearTimeout(timer);
        resolve(s);
      });
      s.once("error", (e) => {
        clearTimeout(timer);
        reject(new PortError(e.message.includes("ECONNREFUSED") ? "unplugged" : "io", `Connecting to ${host}:${port} failed: ${e.message}`, { cause: e }));
      });
    });
    socket.setNoDelay(true);
    socket.on("error", () => {
      /* surfaced through the streams ending */
    });
    this.socket = socket;
    this.readableStream = Readable.toWeb(socket) as ReadableStream<Uint8Array>;
    this.writableStream = Writable.toWeb(socket);
  }

  async close(): Promise<void> {
    const socket = this.socket;
    this.socket = null;
    this.readableStream = null;
    this.writableStream = null;
    if (!socket) return;
    await new Promise<void>((resolve) => {
      socket.once("close", () => {
        resolve();
      });
      socket.destroy();
    });
  }
}
