/**
 * Typed errors. Every failure the library raises is one of these, so a caller can switch
 * on `name` (or `instanceof`) and never has to parse a message.
 */
/** Base class; `name` is the concrete class name. */
export declare class UnidenApiError extends Error {
    readonly name: string;
    constructor(message: string, options?: ErrorOptions);
}
/** A frame that could not be decoded: bad form, truncated lines, malformed XML. */
export declare class ProtocolError extends UnidenApiError {
    /** The raw bytes that failed, as Latin-1 text, when known. */
    readonly frame: string | undefined;
    constructor(message: string, frame?: string, options?: ErrorOptions);
}
/**
 * No reply within the timeout. There are no transaction ids, so the outcome of the
 * command is unknown: it may have been applied, or may still be applied later.
 */
export declare class CommandTimeout extends UnidenApiError {
    readonly command: string;
    readonly timeoutMs: number;
    readonly outcome: "unknown";
    /** Whether the connection was closed (the default) or kept with the reply abandoned. */
    readonly connectionClosed: boolean;
    constructor(command: string, timeoutMs: number, connectionClosed: boolean);
}
/**
 * The radio refused the command. `ERR` is a format or value error (or an unknown command);
 * `NG` means "not now": the command is known but refused in the radio's current state or
 * mode (inside a menu, while loading, in program mode).
 */
export declare class CommandRefused extends UnidenApiError {
    readonly command: string;
    readonly reply: "ERR" | "NG";
    /** The error code some commands append (`URC,ERR,0002`), when present. */
    readonly code: string | undefined;
    constructor(command: string, reply: "ERR" | "NG", code?: string, detail?: string);
}
/**
 * Rejected before sending. The radio's parser checks only the number of fields and answers
 * OK to values it does not understand, so the library validates every argument itself.
 */
export declare class ArgumentError extends UnidenApiError {
    readonly command: string;
    readonly argument: string | undefined;
    constructor(command: string, message: string, argument?: string);
}
/** Opening or using the port failed. `userMessage` is fit to show a user as is. */
export declare class PortError extends UnidenApiError {
    readonly kind: PortErrorKind;
    readonly userMessage: string;
    constructor(kind: PortErrorKind, userMessage: string, options?: ErrorOptions);
}
export type PortErrorKind = "unsupported" | "insecure" | "denied" | "in-use" | "unplugged" | "closed" | "io";
/** An HTTP API reply with an error status, carrying the same body the server sent. */
export declare class APIError extends UnidenApiError {
    readonly status: number;
    readonly body: unknown;
    constructor(status: number, body: unknown, message?: string);
}
//# sourceMappingURL=errors.d.ts.map