import type { RadioPort, RadioPortOpenOptions } from "../../core/port.js";
export interface TcpPortOptions {
    host: string;
    port: number;
    /** Milliseconds to wait for the connection; default 5000. */
    connectTimeoutMs?: number;
}
export declare class TcpPort implements RadioPort {
    readonly options: TcpPortOptions;
    private socket;
    private readableStream;
    private writableStream;
    constructor(options: TcpPortOptions);
    get readable(): ReadableStream<Uint8Array> | null;
    get writable(): WritableStream<Uint8Array> | null;
    open(_options?: RadioPortOpenOptions): Promise<void>;
    close(): Promise<void>;
}
//# sourceMappingURL=tcp.d.ts.map