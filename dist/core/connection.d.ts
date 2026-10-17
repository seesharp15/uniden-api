import { FrameDecoder, FrameError, type Frame } from "./framing.js";
import type { RadioPort } from "./port.js";
export type EffectClass = "read-only" | "reversible" | "setting" | "destructive" | "hazardous";
/** What the connection asks about a command before sending it. */
export type CommandClassifier = (command: string, parameters: readonly string[]) => {
    effect?: EffectClass;
    denied?: boolean;
} | undefined;
export interface ConnectionOptions {
    /** Default reply timeout in milliseconds. RadioFreq uses 3000 over USB and 1000 in tests. */
    timeout?: number;
    baudRate?: number;
    /** Refuse every command whose effect is not `read-only` (unknown commands count as not read-only). */
    readOnly?: boolean;
    /** Send commands the classifier marks as denied (hazardous ones) anyway. Default false. */
    allowDenied?: boolean;
    /** Says what a command does. The typed command layer supplies one built from the data package. */
    classifier?: CommandClassifier;
    /** How long a discarded reply stays owed before the entry expires (default 180 s). */
    abandonWindowMs?: number;
    maxFrameBytes?: number;
}
export interface RequestOptions {
    /** Reply identifiers that satisfy this request (default: the command's own name). */
    expect?: string | readonly string[];
    /** Timeout for this request, milliseconds. */
    timeout?: number;
    /** False for commands that answer nothing (`KAL`, `PSI`, `PWF`): resolves to null once written. */
    response?: boolean;
    /** `"fail"` (default) closes the connection on timeout; `"abandon"` keeps it and discards the late reply. */
    onTimeout?: "fail" | "abandon";
    /** Opt in to a denied command for this one request. */
    allowDenied?: boolean;
}
export type FrameListener = (frame: Frame) => void;
export type CloseListener = (reason: Error | null) => void;
/** Replies the radio sends as several XML documents back to back, each with a Footer EOT. */
export declare const PAGED: ReadonlySet<string>;
export declare function isLastPage(frame: Frame): boolean;
/** One reply from several pages: the first page's root, every page's items, the last footer. */
export declare function joinPages(pages: Frame[]): Frame;
export declare class Connection {
    readonly port: RadioPort;
    readonly timeout: number;
    readonly decoder: FrameDecoder;
    frameErrors: number;
    lastFrameError: FrameError | null;
    /** Lines with no command name, dropped: torn halves and late tails, not unreadable replies. */
    fragments: number;
    lastFragment: FrameError | null;
    /** Late replies discarded because their request had been abandoned. */
    abandonedReplies: number;
    private readonly options;
    private pending;
    private failure;
    private closed;
    private opened;
    private queue;
    private reader;
    private writer;
    private readonly frameListeners;
    private readonly closeListeners;
    private owed;
    constructor(port: RadioPort, options?: ConnectionOptions);
    get connected(): boolean;
    /** Why the connection is down, when it is. */
    get closeReason(): Error | null;
    open(): Promise<void>;
    /** Every unsolicited frame: push streams, analysis documents, discarded late replies. */
    addFrameListener(listener: FrameListener): () => void;
    /** Notified once when the link closes, with the failure, or null for a clean close. */
    onClose(listener: CloseListener): () => void;
    /** Runs `work` with nothing else interleaved on the wire. Use `send` inside it. */
    transaction<T>(work: () => T | Promise<T>): Promise<T>;
    /** The next `length` bytes are one raw frame named `command` (FRX); see FrameDecoder.expectRaw. */
    expectRaw(command: string, length: number): void;
    /** Frames named here that arrive with nothing waiting are kept for `receive`, not passed on as unsolicited. */
    private held;
    /**
     * From now on, a frame named `expect` that arrives before `receive` waits for it is kept for it: the SUM
     * after a file can come in the same read as the file's last bytes. Inside a transaction.
     */
    holdFor(expect: string | string[]): void;
    /** Waits for a frame named `expect` without sending anything (the SUM after a file). Inside a transaction. */
    receive(expect: string | string[], options?: RequestOptions): Promise<Frame>;
    /** Writes bytes as they are, with no terminator and no reply awaited (FTX's file). Inside a transaction. */
    writeRaw(bytes: Uint8Array): Promise<void>;
    /** Sends one command and returns its reply. Serialized with every other request. */
    request(command: string, parameters?: readonly (string | number)[], options?: RequestOptions): Promise<Frame | null>;
    /** Sends one raw line (the console's escape hatch); the reply is matched by the line's first field. */
    requestLine(line: string, options?: RequestOptions): Promise<Frame | null>;
    /** Sends a HomePatrol tab-layer command with its checksum. */
    requestTab(fields: readonly string[], options?: RequestOptions): Promise<Frame | null>;
    /** Writes directly; the caller holds the transaction. */
    send(command: string, parameters?: readonly (string | number)[], options?: RequestOptions): Promise<Frame | null>;
    sendLine(line: string, options?: RequestOptions): Promise<Frame | null>;
    private guard;
    private exchange;
    private write;
    private abandon;
    /** Swallows a late reply nobody waits for. Must run before matching the pending request. */
    private discard;
    private deliver;
    private readLoop;
    private report;
    private check;
    private fail;
    close(): Promise<void>;
}
//# sourceMappingURL=connection.d.ts.map