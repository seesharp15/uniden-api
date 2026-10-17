import type { RadioPort, RadioPortInfo, RadioPortOpenOptions } from "../port.js";
export declare class MemoryPort implements RadioPort {
    readonly name: string;
    private inbound;
    private outbound;
    private peer;
    private opened;
    private readonly info;
    constructor(name?: string, info?: RadioPortInfo);
    /** Wires two ports so that what one writes the other reads. */
    static pair(nameA?: string, nameB?: string): [MemoryPort, MemoryPort];
    get readable(): ReadableStream<Uint8Array> | null;
    get writable(): WritableStream<Uint8Array> | null;
    getInfo(): RadioPortInfo;
    open(_options?: RadioPortOpenOptions): Promise<void>;
    close(): Promise<void>;
    private peerClosed;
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
export declare class ScriptedPort implements RadioPort {
    private opened;
    private readonly out;
    private readonly writer;
    private readonly sink;
    private carry;
    private chain;
    readonly written: string[];
    private readonly options;
    constructor(options: ScriptedPortOptions);
    get readable(): ReadableStream<Uint8Array> | null;
    get writable(): WritableStream<Uint8Array> | null;
    open(_options?: RadioPortOpenOptions): Promise<void>;
    close(): Promise<void>;
    /** Pushes unsolicited bytes to the reader, as a push stream or a late reply would. */
    emit(data: Uint8Array | string): Promise<void>;
    /** The write completes at once, as a serial port's does; replies follow asynchronously, in order. */
    private onWrite;
    private answer;
}
//# sourceMappingURL=memory.d.ts.map