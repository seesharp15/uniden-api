import type { RadioPort, RadioPortInfo, RadioPortOpenOptions } from "../port.js";
export interface InjectedBytes {
    /** Matched against each inbound chunk as Latin-1 text. */
    when: RegExp;
    /** Latin-1 text pushed to the reader. */
    bytes: string;
    /** Before the matching chunk (default) or after it. */
    position?: "before" | "after";
    /** Only the first matching chunk (default: every one). */
    once?: boolean;
}
export interface FaultPlan {
    /**
     * Which inbound bytes to drop: called with the byte's index over everything the radio has sent since
     * the port opened, and the byte. True drops it.
     */
    dropBytes?: (index: number, byte: number) => boolean;
    /** How long each inbound chunk is held before the reader sees it, in milliseconds. */
    delayMs?: number | ((chunk: Uint8Array) => number);
    /** Bytes the radio never sent, placed around the chunks that match. */
    inject?: InjectedBytes[];
}
/** A port whose inbound stream is damaged on purpose; writes go through untouched. */
export declare class FaultyPort implements RadioPort {
    readonly inner: RadioPort;
    readonly plan: FaultPlan;
    /** How many inbound bytes were dropped since the port opened. */
    dropped: number;
    /** How many injections were made since the port opened. */
    injected: number;
    private readableStream;
    private received;
    private readonly spent;
    constructor(inner: RadioPort, plan: FaultPlan);
    get readable(): ReadableStream<Uint8Array> | null;
    get writable(): WritableStream<Uint8Array> | null;
    getInfo(): RadioPortInfo;
    open(options?: RadioPortOpenOptions): Promise<void>;
    private push;
    private drop;
    close(): Promise<void>;
}
//# sourceMappingURL=faults.d.ts.map