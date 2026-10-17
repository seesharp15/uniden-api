import type { RadioPort, RadioPortInfo, RadioPortOpenOptions } from "../port.js";
export interface SessionExchange {
    /** The line the client sent, without its carriage return. */
    sent: string;
    /** What the radio sent back, chunk by chunk, with its own terminators. */
    received: string[];
}
export interface Session {
    version: 1;
    description: string;
    /** Where it came from: a radio (model, firmware, date) or the emulator and the script that drove it. */
    source: string;
    model: string;
    firmware: string;
    exchanges: SessionExchange[];
}
export interface SessionMismatch {
    /** Which exchange (0-based) the client departed from the recording at. */
    at: number;
    expected: string;
    got: string;
}
/**
 * Replays a session. Each line written must equal the next recorded line byte for byte; the recorded
 * reply then follows. A line that differs, or one past the end of the recording, fails the write with
 * a `PortError` that names the exchange, so the connection closes at the first departure.
 */
export declare class SessionPort implements RadioPort {
    readonly session: Session;
    readonly mismatches: SessionMismatch[];
    /** The next exchange expected. */
    cursor: number;
    private opened;
    private carry;
    private readonly out;
    private readonly sink;
    private readonly writer;
    private chain;
    constructor(session: Session);
    /** Whether every recorded exchange has been replayed. */
    get finished(): boolean;
    get readable(): ReadableStream<Uint8Array> | null;
    get writable(): WritableStream<Uint8Array> | null;
    getInfo(): RadioPortInfo;
    open(_options?: RadioPortOpenOptions): Promise<void>;
    close(): Promise<void>;
    private onWrite;
}
/** Wraps a port and records every line written and every chunk read into a session. */
export declare class RecordingPort implements RadioPort {
    readonly inner: RadioPort;
    readonly exchanges: SessionExchange[];
    private readableStream;
    private writableStream;
    private carry;
    constructor(inner: RadioPort);
    get readable(): ReadableStream<Uint8Array> | null;
    get writable(): WritableStream<Uint8Array> | null;
    getInfo(): RadioPortInfo;
    open(options?: RadioPortOpenOptions): Promise<void>;
    /** The session recorded so far. */
    session(meta: Pick<Session, "description" | "source" | "model" | "firmware">): Session;
    close(): Promise<void>;
}
//# sourceMappingURL=session.d.ts.map