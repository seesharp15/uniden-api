/**
 * The emulator on a TCP socket, so that any client of the library (or any other program that
 * speaks the protocol over TCP) can talk to a radio that does not exist. One client at a time
 * owns the radio, as one process owns a serial port; a second connection is refused.
 */
import { type Server } from "node:net";
import type { Emulator } from "../emulator/index.js";
export interface EmulatorServerOptions {
    emulator: Emulator;
    host?: string;
    /** 0 picks a free port. */
    port?: number;
    log?: (line: string) => void;
}
export interface EmulatorServer {
    address: {
        host: string;
        port: number;
    };
    server: Server;
    close(): Promise<void>;
}
export declare function serveEmulator(options: EmulatorServerOptions): Promise<EmulatorServer>;
//# sourceMappingURL=emulate.d.ts.map