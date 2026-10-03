/**
 * The Node serial port adapter: wraps the `serialport` package as a `RadioPort`.
 *
 * One process owns the port. On macOS `/dev/cu.*` allows a second open that silently steals
 * bytes from the first reader, so before opening, the adapter asks `lsof` whether another
 * process already holds the device and refuses if one does. The check can be turned off.
 */
import { execFile } from "node:child_process";
import { Readable, Writable } from "node:stream";
import { PortError } from "../../core/errors.js";
import { DEFAULT_BAUD_RATE, UNIDEN_USB_VENDOR_ID, type RadioPort, type RadioPortInfo, type RadioPortOpenOptions } from "../../core/port.js";

export interface SerialPortLike {
  open(callback?: (error: Error | null) => void): void;
  close(callback?: (error: Error | null) => void): void;
  readonly isOpen: boolean;
  on(event: "error", listener: (error: Error) => void): unknown;
  /** Discards bytes already received (serialport's flush). */
  flush?(callback?: (error: Error | null) => void): void;
  /** serialport's binding; on Unix it carries the fd poller the reads wait on. */
  readonly port?: { poller?: { poll(flags: number): void } } | undefined;
}

/** libuv's writable poll flag, as @serialport/bindings-cpp's poller takes it. */
const UV_WRITABLE = 2;
/** How often the read side is nudged on macOS (see `nudgeReads`). */
const NUDGE_MS = 20;

export interface SerialPortModule {
  SerialPort: new (options: { path: string; baudRate: number; autoOpen: boolean; dataBits?: number; stopBits?: number; parity?: string }) => SerialPortLike & Readable & Writable;
  list?: () => Promise<{ path: string; vendorId?: string; productId?: string; manufacturer?: string; serialNumber?: string }[]>;
}

export interface NodeSerialPortOptions {
  baudRate?: number;
  /** Skip the check that refuses a device another process holds. */
  skipHoldCheck?: boolean;
  usbVendorId?: number;
  usbProductId?: number;
  /** The `serialport` module, for tests; default: a dynamic import of "serialport". */
  module?: SerialPortModule;
}

async function loadSerialport(): Promise<SerialPortModule> {
  try {
    const mod = (await import("serialport")) as unknown as { SerialPort: SerialPortModule["SerialPort"] & { list?: SerialPortModule["list"] } };
    const loaded: SerialPortModule = { SerialPort: mod.SerialPort };
    const list = mod.SerialPort.list;
    if (list) loaded.list = list.bind(mod.SerialPort);
    return loaded;
  } catch (e) {
    throw new PortError("unsupported", "The serialport package is not installed. Run: npm install serialport", { cause: e });
  }
}

/** Process ids, other than ours, that hold the device open (empty when `lsof` is unavailable). */
export function processesHolding(path: string, timeoutMs = 2000): Promise<number[]> {
  return new Promise((resolve) => {
    if (process.platform === "win32") {
      resolve([]);
      return;
    }
    execFile("lsof", ["-t", path], { timeout: timeoutMs }, (_error, stdout) => {
      const pids = stdout
        .split(/\s+/)
        .map((s) => Number(s))
        .filter((n) => Number.isInteger(n) && n > 0 && n !== process.pid);
      resolve(pids);
    });
  });
}

export class NodeSerialPort implements RadioPort {
  readonly path: string;
  private readonly options: NodeSerialPortOptions;
  private port: (SerialPortLike & Readable & Writable) | null = null;
  private readableStream: ReadableStream<Uint8Array> | null = null;
  private writableStream: WritableStream<Uint8Array> | null = null;
  private nudge: ReturnType<typeof setInterval> | null = null;

  constructor(path: string, options: NodeSerialPortOptions = {}) {
    this.path = path;
    this.options = options;
  }

  get readable(): ReadableStream<Uint8Array> | null {
    return this.readableStream;
  }

  get writable(): WritableStream<Uint8Array> | null {
    return this.writableStream;
  }

  getInfo(): RadioPortInfo {
    const info: RadioPortInfo = {};
    if (this.options.usbVendorId !== undefined) info.usbVendorId = this.options.usbVendorId;
    if (this.options.usbProductId !== undefined) info.usbProductId = this.options.usbProductId;
    return info;
  }

  async open(options: RadioPortOpenOptions = {}): Promise<void> {
    if (this.port) throw new PortError("in-use", `${this.path} is already open in this process.`);
    if (!this.options.skipHoldCheck) {
      const pids = await processesHolding(this.path);
      if (pids.length) throw new PortError("in-use", `${this.path} is held by another process (pid ${pids.join(", ")}). One process owns the port; close the other one first.`);
    }
    const mod = this.options.module ?? (await loadSerialport());
    const port = new mod.SerialPort({ path: this.path, baudRate: options.baudRate ?? this.options.baudRate ?? DEFAULT_BAUD_RATE, autoOpen: false, dataBits: 8, stopBits: 1, parity: "none" });
    await new Promise<void>((resolve, reject) => {
      port.open((error) => {
        if (error) reject(classify(this.path, error));
        else resolve();
      });
    });
    port.on("error", () => {
      /* surfaced through the streams ending */
    });
    // bytes left from a program that closed the port mid-reply would read as the start of our first reply
    await new Promise<void>((resolve) => {
      if (port.flush) port.flush(() => { resolve(); });
      else resolve();
    });
    this.nudgeReads(port);
    this.port = port;
    this.readableStream = Readable.toWeb(port) as ReadableStream<Uint8Array>;
    this.writableStream = Writable.toWeb(port);
  }

  /**
   * On macOS 27 (serialport 13) the poller that wakes reads never reports a USB serial device readable
   * on its own: every reply arrived only when the next command was written, one command late, and the
   * connection fell out of step after the first menu (measured on the owner's SDS100, 2026-10-03).
   * Asking the poller for writability wakes it, and it then hands over what is waiting, so the read side
   * is nudged every NUDGE_MS while the port is open. Elsewhere it is not needed and not done.
   */
  private nudgeReads(port: SerialPortLike): void {
    if (process.platform !== "darwin") return;
    this.nudge = setInterval(() => {
      try {
        port.port?.poller?.poll(UV_WRITABLE);
      } catch {
        /* closing */
      }
    }, NUDGE_MS);
    this.nudge.unref();
  }

  async close(): Promise<void> {
    if (this.nudge) clearInterval(this.nudge);
    this.nudge = null;
    const port = this.port;
    this.port = null;
    this.readableStream = null;
    this.writableStream = null;
    if (!port?.isOpen) return;
    await new Promise<void>((resolve) => {
      port.close(() => {
        resolve();
      });
    });
  }
}

function classify(path: string, error: Error): PortError {
  const msg = error.message;
  if (/busy|in use|EBUSY|locked|Resource temporarily unavailable/i.test(msg)) return new PortError("in-use", `${path} is in use by another program. Close it and try again.`, { cause: error });
  if (/denied|permission|EACCES/i.test(msg)) return new PortError("denied", `Permission to open ${path} was denied.`, { cause: error });
  if (/not found|ENOENT|no such|cannot open/i.test(msg)) return new PortError("unplugged", `${path} was not found. Is the scanner plugged in and in Serial Port mode?`, { cause: error });
  return new PortError("io", `Opening ${path} failed: ${msg}`, { cause: error });
}

export interface FoundPort {
  path: string;
  usbVendorId?: number;
  usbProductId?: number;
  manufacturer?: string;
}

/** Serial ports on this machine, Uniden's first; `all` lists every port. */
export async function listPorts(options: { all?: boolean; module?: SerialPortModule } = {}): Promise<FoundPort[]> {
  const mod = options.module ?? (await loadSerialport());
  if (!mod.list) return [];
  const found: FoundPort[] = [];
  for (const p of await mod.list()) {
    const vendor = p.vendorId ? parseInt(p.vendorId, 16) : undefined;
    const product = p.productId ? parseInt(p.productId, 16) : undefined;
    const entry: FoundPort = { path: p.path };
    if (vendor !== undefined && Number.isFinite(vendor)) entry.usbVendorId = vendor;
    if (product !== undefined && Number.isFinite(product)) entry.usbProductId = product;
    if (p.manufacturer) entry.manufacturer = p.manufacturer;
    if (options.all || entry.usbVendorId === UNIDEN_USB_VENDOR_ID) found.push(entry);
  }
  found.sort((a, b) => Number(b.usbVendorId === UNIDEN_USB_VENDOR_ID) - Number(a.usbVendorId === UNIDEN_USB_VENDOR_ID));
  return found;
}
