/**
 * uniden-api/web: Web Serial helpers. Browser only (Chromium-based desktop browsers).
 *
 * A real Web Serial `SerialPort` satisfies `RadioPort` as is; these helpers cover what a page
 * has to do around it: tell whether Web Serial is usable, ask for a port filtered to Uniden's
 * vendor id, reopen an already granted port on the next visit without prompting, turn open
 * failures into messages fit for a user, and find a local scanner service the page's own
 * server names (never guessed).
 */
import { PortError } from "../core/errors.js";
import { UNIDEN_USB_VENDOR_ID, type RadioPort } from "../core/port.js";
export { UNIDEN_USB_VENDOR_ID };
/** The members of the Web Serial API this entry point uses; TypeScript's DOM library lacks them. */
export interface WebSerialPortFilter {
    usbVendorId?: number;
    usbProductId?: number;
}
export interface WebSerialPort extends RadioPort {
    addEventListener?(type: "disconnect", listener: (event: Event) => void): void;
}
export interface WebSerial {
    requestPort(options?: {
        filters?: WebSerialPortFilter[];
    }): Promise<WebSerialPort>;
    getPorts(): Promise<WebSerialPort[]>;
    addEventListener?(type: "disconnect" | "connect", listener: (event: Event) => void): void;
}
export type SerialSupport = {
    supported: true;
} | {
    supported: false;
    reason: "insecure" | "unsupported";
    detail: string;
};
/** Whether this page can open a serial connection. Does not trust the bare presence of `navigator.serial`. */
export declare function serialSupport(): SerialSupport;
export interface PortMemoryOptions {
    /** The storage key that remembers a port was granted; default `uniden-api.portGranted`. */
    storageKey?: string;
}
/** Whether a port has been granted here before. Storage failures read as "yes", so a prompt is never skipped by mistake. */
export declare function portWasGranted(options?: PortMemoryOptions): boolean;
export declare function rememberPortGranted(options?: PortMemoryOptions): void;
export declare function forgetPortGranted(options?: PortMemoryOptions): void;
/**
 * A previously granted port, reopened without a prompt, or null. Asked only once a port has
 * been granted here: on macOS, Chrome's port lookup also goes through Bluetooth serial ports,
 * and a first visit that asks gets the system's Bluetooth prompt for nothing.
 */
export declare function rememberedPort(options?: PortMemoryOptions): Promise<WebSerialPort | null>;
/** Asks the user for a port, filtered to Uniden's vendor id. Must run from a user gesture. */
export declare function requestPort(options?: {
    filters?: WebSerialPortFilter[];
} & PortMemoryOptions): Promise<WebSerialPort>;
/** Turns a Web Serial failure into a PortError with a message fit to show a user. */
export declare function openFailure(error: unknown): PortError;
/** Calls `listener` when the given port is unplugged. Returns an unsubscribe function. */
export declare function onPortDisconnect(port: WebSerialPort, listener: () => void): () => void;
/** A local service answers `/health` with JSON carrying `connected`; a static host answers with a page or a 404. */
export declare function answersHealth(url: string, fetcher?: typeof fetch): Promise<boolean>;
/**
 * The origin of a local scanner service the page's own server names (`{"port": 8001}` at
 * `/live/local-service.json` by default), when the page is served from loopback and the service
 * answers `/health`. Never guesses a port: a page would otherwise take over whatever service
 * happens to be listening on the machine.
 */
export declare function detectLocalService(options?: {
    manifestPath?: string;
    fetcher?: typeof fetch;
    location?: {
        hostname: string;
        origin: string;
    };
}): Promise<string | null>;
//# sourceMappingURL=index.d.ts.map