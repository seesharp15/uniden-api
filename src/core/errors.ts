/**
 * Typed errors. Every failure the library raises is one of these, so a caller can switch
 * on `name` (or `instanceof`) and never has to parse a message.
 */

/** Base class; `name` is the concrete class name. */
export class UnidenApiError extends Error {
  override readonly name: string;
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = new.target.name;
  }
}

/** A frame that could not be decoded: bad form, truncated lines, malformed XML. */
export class ProtocolError extends UnidenApiError {
  /** The raw bytes that failed, as Latin-1 text, when known. */
  readonly frame: string | undefined;
  constructor(message: string, frame?: string, options?: ErrorOptions) {
    super(message, options);
    this.frame = frame;
  }
}

/**
 * No reply within the timeout. There are no transaction ids, so the outcome of the
 * command is unknown: it may have been applied, or may still be applied later.
 */
export class CommandTimeout extends UnidenApiError {
  readonly command: string;
  readonly timeoutMs: number;
  readonly outcome = "unknown" as const;
  /** Whether the connection was closed (the default) or kept with the reply abandoned. */
  readonly connectionClosed: boolean;
  constructor(command: string, timeoutMs: number, connectionClosed: boolean) {
    super(
      `${command}: no reply within ${timeoutMs} ms; outcome unknown` +
        (connectionClosed ? "; connection closed" : "; late reply will be discarded"),
    );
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
  readonly command: string;
  readonly reply: "ERR" | "NG";
  /** The error code some commands append (`URC,ERR,0002`), when present. */
  readonly code: string | undefined;
  constructor(command: string, reply: "ERR" | "NG", code?: string, detail?: string) {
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
  readonly command: string;
  readonly argument: string | undefined;
  constructor(command: string, message: string, argument?: string) {
    super(`${command}: ${message}`);
    this.command = command;
    this.argument = argument;
  }
}

/** Opening or using the port failed. `userMessage` is fit to show a user as is. */
export class PortError extends UnidenApiError {
  readonly kind: PortErrorKind;
  readonly userMessage: string;
  constructor(kind: PortErrorKind, userMessage: string, options?: ErrorOptions) {
    super(`${kind}: ${userMessage}`, options);
    this.kind = kind;
    this.userMessage = userMessage;
  }
}

export type PortErrorKind =
  | "unsupported" // no Web Serial in this browser
  | "insecure" // Web Serial needs a secure context
  | "denied" // the user declined the port picker
  | "in-use" // another program holds the device
  | "unplugged" // the device went away
  | "closed" // the port is not open
  | "io"; // a read or write failed

/** An HTTP API reply with an error status, carrying the same body the server sent. */
export class APIError extends UnidenApiError {
  readonly status: number;
  readonly body: unknown;
  constructor(status: number, body: unknown, message?: string) {
    super(message ?? `HTTP ${status}`);
    this.status = status;
    this.body = body;
  }
}
