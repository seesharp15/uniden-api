/**
 * How bytes get to the radio.
 *
 * One small interface, the shape of a Web Serial `SerialPort`, so a USB port, a TCP bridge,
 * an in-memory pair for tests and the emulator all plug in the same way. A real Web Serial
 * port satisfies it as is.
 *
 * One process owns the port. On macOS `/dev/cu.*` allows a second open that silently steals
 * bytes from the first reader; the Node adapter refuses a device another process holds.
 */
export interface RadioPort {
    open(options?: RadioPortOpenOptions): Promise<void>;
    close(): Promise<void>;
    readonly readable: ReadableStream<Uint8Array> | null;
    readonly writable: WritableStream<Uint8Array> | null;
    getInfo?(): RadioPortInfo;
}
export interface RadioPortOpenOptions {
    /** Line speed. The radios run 115200 8N1 unless Set Serial Port says otherwise. */
    baudRate?: number;
}
export interface RadioPortInfo {
    usbVendorId?: number;
    usbProductId?: number;
}
/** Uniden America Corp.'s USB vendor id, as the SDS100 enumerates (product id 0x001A). */
export declare const UNIDEN_USB_VENDOR_ID = 6501;
/** The line speed every documented client uses. */
export declare const DEFAULT_BAUD_RATE = 115200;
//# sourceMappingURL=port.d.ts.map