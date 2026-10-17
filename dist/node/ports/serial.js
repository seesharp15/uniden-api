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
import { DEFAULT_BAUD_RATE, UNIDEN_USB_VENDOR_ID } from "../../core/port.js";
/** libuv's writable poll flag, as @serialport/bindings-cpp's poller takes it. */
const UV_WRITABLE = 2;
/** How often the read side is nudged on macOS (see `nudgeReads`). */
const NUDGE_MS = 20;
async function loadSerialport() {
    try {
        const mod = (await import("serialport"));
        const loaded = { SerialPort: mod.SerialPort };
        const list = mod.SerialPort.list;
        if (list)
            loaded.list = list.bind(mod.SerialPort);
        return loaded;
    }
    catch (e) {
        throw new PortError("unsupported", "The serialport package is not installed. Run: npm install serialport", { cause: e });
    }
}
/** Process ids, other than ours, that hold the device open (empty when `lsof` is unavailable). */
export function processesHolding(path, timeoutMs = 2000) {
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
export class NodeSerialPort {
    path;
    options;
    port = null;
    readableStream = null;
    writableStream = null;
    nudge = null;
    constructor(path, options = {}) {
        this.path = path;
        this.options = options;
    }
    get readable() {
        return this.readableStream;
    }
    get writable() {
        return this.writableStream;
    }
    getInfo() {
        const info = {};
        if (this.options.usbVendorId !== undefined)
            info.usbVendorId = this.options.usbVendorId;
        if (this.options.usbProductId !== undefined)
            info.usbProductId = this.options.usbProductId;
        return info;
    }
    async open(options = {}) {
        if (this.port)
            throw new PortError("in-use", `${this.path} is already open in this process.`);
        if (!this.options.skipHoldCheck) {
            const pids = await processesHolding(this.path);
            if (pids.length)
                throw new PortError("in-use", `${this.path} is held by another process (pid ${pids.join(", ")}). One process owns the port; close the other one first.`);
        }
        const mod = this.options.module ?? (await loadSerialport());
        const port = new mod.SerialPort({ path: this.path, baudRate: options.baudRate ?? this.options.baudRate ?? DEFAULT_BAUD_RATE, autoOpen: false, dataBits: 8, stopBits: 1, parity: "none" });
        await new Promise((resolve, reject) => {
            port.open((error) => {
                if (error)
                    reject(classify(this.path, error));
                else
                    resolve();
            });
        });
        port.on("error", () => {
            /* surfaced through the streams ending */
        });
        // bytes left from a program that closed the port mid-reply would read as the start of our first reply
        await new Promise((resolve) => {
            if (port.flush)
                port.flush(() => { resolve(); });
            else
                resolve();
        });
        this.nudgeReads(port);
        this.port = port;
        this.readableStream = Readable.toWeb(port);
        this.writableStream = Writable.toWeb(port);
    }
    /**
     * On macOS 27 (serialport 13) the poller that wakes reads never reports a USB serial device readable
     * on its own: every reply arrived only when the next command was written, one command late, and the
     * connection fell out of step after the first menu (measured on the owner's SDS100, 2026-10-03).
     * Asking the poller for writability wakes it, and it then hands over what is waiting, so the read side
     * is nudged every NUDGE_MS while the port is open. Elsewhere it is not needed and not done.
     */
    nudgeReads(port) {
        if (process.platform !== "darwin")
            return;
        this.nudge = setInterval(() => {
            try {
                port.port?.poller?.poll(UV_WRITABLE);
            }
            catch {
                /* closing */
            }
        }, NUDGE_MS);
        this.nudge.unref();
    }
    async close() {
        if (this.nudge)
            clearInterval(this.nudge);
        this.nudge = null;
        const port = this.port;
        this.port = null;
        this.readableStream = null;
        this.writableStream = null;
        if (!port?.isOpen)
            return;
        await new Promise((resolve) => {
            port.close(() => {
                resolve();
            });
        });
    }
}
function classify(path, error) {
    const msg = error.message;
    if (/busy|in use|EBUSY|locked|Resource temporarily unavailable/i.test(msg))
        return new PortError("in-use", `${path} is in use by another program. Close it and try again.`, { cause: error });
    if (/denied|permission|EACCES/i.test(msg))
        return new PortError("denied", `Permission to open ${path} was denied.`, { cause: error });
    if (/not found|ENOENT|no such|cannot open/i.test(msg))
        return new PortError("unplugged", `${path} was not found. Is the scanner plugged in and in Serial Port mode?`, { cause: error });
    return new PortError("io", `Opening ${path} failed: ${msg}`, { cause: error });
}
/** Serial ports on this machine, Uniden's first; `all` lists every port. */
export async function listPorts(options = {}) {
    const mod = options.module ?? (await loadSerialport());
    if (!mod.list)
        return [];
    const found = [];
    for (const p of await mod.list()) {
        const vendor = p.vendorId ? parseInt(p.vendorId, 16) : undefined;
        const product = p.productId ? parseInt(p.productId, 16) : undefined;
        const entry = { path: p.path };
        if (vendor !== undefined && Number.isFinite(vendor))
            entry.usbVendorId = vendor;
        if (product !== undefined && Number.isFinite(product))
            entry.usbProductId = product;
        if (p.manufacturer)
            entry.manufacturer = p.manufacturer;
        if (options.all || entry.usbVendorId === UNIDEN_USB_VENDOR_ID)
            found.push(entry);
    }
    found.sort((a, b) => Number(b.usbVendorId === UNIDEN_USB_VENDOR_ID) - Number(a.usbVendorId === UNIDEN_USB_VENDOR_ID));
    return found;
}
//# sourceMappingURL=serial.js.map