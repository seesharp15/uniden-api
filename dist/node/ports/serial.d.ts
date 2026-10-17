import { Readable, Writable } from "node:stream";
import { type RadioPort, type RadioPortInfo, type RadioPortOpenOptions } from "../../core/port.js";
export interface SerialPortLike {
    open(callback?: (error: Error | null) => void): void;
    close(callback?: (error: Error | null) => void): void;
    readonly isOpen: boolean;
    on(event: "error", listener: (error: Error) => void): unknown;
    /** Discards bytes already received (serialport's flush). */
    flush?(callback?: (error: Error | null) => void): void;
    /** serialport's binding; on Unix it carries the fd poller the reads wait on. */
    readonly port?: {
        poller?: {
            poll(flags: number): void;
        };
    } | undefined;
}
export interface SerialPortModule {
    SerialPort: new (options: {
        path: string;
        baudRate: number;
        autoOpen: boolean;
        dataBits?: number;
        stopBits?: number;
        parity?: string;
    }) => SerialPortLike & Readable & Writable;
    list?: () => Promise<{
        path: string;
        vendorId?: string;
        productId?: string;
        manufacturer?: string;
        serialNumber?: string;
    }[]>;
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
/** Process ids, other than ours, that hold the device open (empty when `lsof` is unavailable). */
export declare function processesHolding(path: string, timeoutMs?: number): Promise<number[]>;
export declare class NodeSerialPort implements RadioPort {
    readonly path: string;
    private readonly options;
    private port;
    private readableStream;
    private writableStream;
    private nudge;
    constructor(path: string, options?: NodeSerialPortOptions);
    get readable(): ReadableStream<Uint8Array> | null;
    get writable(): WritableStream<Uint8Array> | null;
    getInfo(): RadioPortInfo;
    open(options?: RadioPortOpenOptions): Promise<void>;
    /**
     * On macOS 27 (serialport 13) the poller that wakes reads never reports a USB serial device readable
     * on its own: every reply arrived only when the next command was written, one command late, and the
     * connection fell out of step after the first menu (measured on the owner's SDS100, 2026-10-03).
     * Asking the poller for writability wakes it, and it then hands over what is waiting, so the read side
     * is nudged every NUDGE_MS while the port is open. Elsewhere it is not needed and not done.
     */
    private nudgeReads;
    close(): Promise<void>;
}
export interface FoundPort {
    path: string;
    usbVendorId?: number;
    usbProductId?: number;
    manufacturer?: string;
}
/** Serial ports on this machine, Uniden's first; `all` lists every port. */
export declare function listPorts(options?: {
    all?: boolean;
    module?: SerialPortModule;
}): Promise<FoundPort[]>;
//# sourceMappingURL=serial.d.ts.map