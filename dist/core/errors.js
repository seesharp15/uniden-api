/**
 * Typed errors. Every failure the library raises is one of these, so a caller can switch
 * on `name` (or `instanceof`) and never has to parse a message.
 */
/** Base class; `name` is the concrete class name. */
export class UnidenApiError extends Error {
    name;
    constructor(message, options) {
        super(message, options);
        this.name = new.target.name;
    }
}
/** A frame that could not be decoded: bad form, truncated lines, malformed XML. */
export class ProtocolError extends UnidenApiError {
    /** The raw bytes that failed, as Latin-1 text, when known. */
    frame;
    constructor(message, frame, options) {
        super(message, options);
        this.frame = frame;
    }
}
/**
 * No reply within the timeout. There are no transaction ids, so the outcome of the
 * command is unknown: it may have been applied, or may still be applied later.
 */
export class CommandTimeout extends UnidenApiError {
    command;
    timeoutMs;
    outcome = "unknown";
    /** Whether the connection was closed (the default) or kept with the reply abandoned. */
    connectionClosed;
    constructor(command, timeoutMs, connectionClosed) {
        super(`${command}: no reply within ${timeoutMs} ms; outcome unknown` +
            (connectionClosed ? "; connection closed" : "; late reply will be discarded"));
        this.command = command;
        this.timeoutMs = timeoutMs;
        this.connectionClosed = connectionClosed;
    }
}
/**
 * The radio refused the command. `ERR` is a format or value error (or an unknown command);
 * `NG` means "not now": the command is known but refused in the radio's current state or
 * mode (inside a menu, while loading, in program mode).
 */
export class CommandRefused extends UnidenApiError {
    command;
    reply;
    /** The error code some commands append (`URC,ERR,0002`), when present. */
    code;
    constructor(command, reply, code, detail) {
        super(`${command}: ${reply}${code ? " " + code : ""}${detail ? ": " + detail : ""}`);
        this.command = command;
        this.reply = reply;
        this.code = code;
    }
}
/**
 * Rejected before sending. The radio's parser checks only the number of fields and answers
 * OK to values it does not understand, so the library validates every argument itself.
 */
export class ArgumentError extends UnidenApiError {
    command;
    argument;
    constructor(command, message, argument) {
        super(`${command}: ${message}`);
        this.command = command;
        this.argument = argument;
    }
}
/** Opening or using the port failed. `userMessage` is fit to show a user as is. */
export class PortError extends UnidenApiError {
    kind;
    userMessage;
    constructor(kind, userMessage, options) {
        super(`${kind}: ${userMessage}`, options);
        this.kind = kind;
        this.userMessage = userMessage;
    }
}
/** An HTTP API reply with an error status, carrying the same body the server sent. */
export class APIError extends UnidenApiError {
    status;
    body;
    constructor(status, body, message) {
        super(message ?? `HTTP ${status}`);
        this.status = status;
        this.body = body;
    }
}
//# sourceMappingURL=errors.js.map