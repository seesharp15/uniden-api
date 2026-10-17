/**
 * Bytes to frames and back.
 *
 * The remote command protocol is lines of comma-separated fields ending in CR. A reply starts
 * with the command's name; the error forms are a bare `ERR` or `NG`, or `CMD,ERR[,code]` and
 * `CMD,NG`. An XML reply is a header line `CMD,<XML>,` followed by one document that may span
 * several reads; paged lists send one such frame per page. The HomePatrol layer that the SDS100
 * also answers is tab-separated and ends in a decimal checksum. A few commands answer a
 * fixed-length binary payload that must never be scanned for a line terminator.
 *
 * Display text is not UTF-8: every frame is decoded as Latin-1, byte for byte, and never
 * transcoded (Windows-1252 would turn the glyph bytes 0x80-0x9F into quotes and dashes).
 */
import { ProtocolError } from "./errors.js";
import { type XmlNode } from "./xml.js";
/**
 * The radio's receive buffer, CR included. A 257-byte frame overflows on the CR, so the radio
 * never sees end-of-line, never replies, and the link is wedged until it is reopened. 258 bytes
 * and more get `ERR`. Measured on the SDS100, firmware 1.23.15, 2026-09-29.
 */
export declare const MAX_COMMAND_BYTES = 256;
/** Latin-1, byte for byte. Not TextDecoder("latin1"), which the Encoding standard maps to Windows-1252. */
export declare function decodeLatin1(bytes: Uint8Array): string;
/** Latin-1 encoder; characters above 0xFF are refused. */
export declare function encodeLatin1(text: string): Uint8Array;
export interface EncodeOptions {
    /** Allow Latin-1 bytes 0xA0-0xFF in parameters (menu text can carry them); default printable ASCII only. */
    allowLatin1?: boolean;
}
/**
 * Builds a command frame: `NAME,field,field\r`. Refuses commas, CR, LF and NUL inside a field
 * (MSV uses tabs where a value needs a comma), refuses anything over the radio's buffer, and
 * refuses non-printable bytes. Lower-case names (`cdb`, `rdc`) are commands of their own.
 */
export declare function encodeCommand(name: string, parameters?: readonly (string | number)[], options?: EncodeOptions): Uint8Array;
/** Encodes one raw line (no validation of its shape) with the buffer guard. */
export declare function encodeLine(line: string): Uint8Array;
/**
 * The HomePatrol layer's checksum: the decimal sum of every byte before it, tabs included.
 * `AUF\tERR\t` sums to 471, which is what the SDS100 answers to a bare `AUF`.
 */
export declare function tabChecksum(prefix: Uint8Array): number;
/** Builds a HomePatrol-layer frame: `CMD\targ\t...\t<sum>\r`. */
export declare function encodeTabCommand(fields: readonly string[]): Uint8Array;
export type FrameKind = "text" | "xml" | "binary" | "tab";
export interface Frame {
    /** The reply's identifier: the command name, or `ERR` / `NG` for the bare error forms. */
    command: string;
    /** The fields after the identifier, split on commas (tabs for the tab layer), Latin-1 text. */
    fields: string[];
    /** Every byte of the frame including its terminator. */
    raw: Uint8Array;
    kind: FrameKind;
    /** The parsed document for XML frames. */
    xml?: XmlNode;
    /** The payload for binary frames. */
    binary?: Uint8Array;
    /** For tab-layer frames: whether the trailing checksum matched. */
    checksumOk?: boolean;
}
/** The reply classes the radios use. `CMD,OK` and friends are the command-prefixed forms. */
export type ReplyClass = "OK" | "ERR" | "NG" | "CMD,OK" | "CMD,ERR" | "CMD,NG" | "data";
/** Classifies a text frame as the radio's reply grammar sees it. */
export declare function replyClass(frame: Frame): ReplyClass;
export declare function isErrorFrame(frame: Frame): boolean;
/**
 * One frame the decoder could not read. Its bytes are consumed, so decoding continues; the
 * connection decides whether the pending request fails.
 */
export declare class FrameError extends ProtocolError {
    readonly raw: Uint8Array;
    /** A line that starts with no command name: no request's reply, so it fails none. */
    readonly fragment: boolean;
    constructor(message: string, raw: Uint8Array, options?: {
        fragment?: boolean;
    });
}
export declare function describeBytes(raw: Uint8Array, limit?: number): string;
export interface DecoderOptions {
    /** Refuse to buffer more than this; default 4 MiB. */
    maxFrameBytes?: number;
}
export interface DecodeResult {
    frames: Frame[];
    /** Frames that could not be read, in order; their bytes are consumed. */
    errors: FrameError[];
}
/**
 * Incremental decoder. Feed it every chunk the port delivers; it returns complete frames and
 * keeps the rest. XML documents are assembled across chunks; back-to-back documents come out
 * as separate frames; binary payloads are read by configured length; empty lines are skipped.
 */
export declare class FrameDecoder {
    private buffer;
    private readonly binary;
    /** The next `length` bytes are one raw payload (FRX: a card file, with no header). */
    private raw;
    private xmlHeader;
    private readonly maxFrameBytes;
    constructor(options?: DecoderOptions);
    /** Bytes held back, waiting for a terminator or the rest of a document. */
    get pending(): number;
    /** Declares that replies to `command` carry a fixed-length binary payload after `command,`. */
    configureBinary(command: string, length: number | null): void;
    /**
     * Takes the next `length` bytes, whatever they hold, as one frame named `command` (kind binary).
     * FRX sends a file's bytes with no header and the file's own CR and LF inside, so it cannot be read
     * by line; the SUM=XXXX line after it is read as a frame named SUM.
     */
    expectRaw(command: string, length: number): void;
    /** Drops everything held back (after a reconnect). */
    reset(): void;
    feed(chunk: Uint8Array): DecodeResult;
    private matchBinary;
    private consume;
}
//# sourceMappingURL=framing.d.ts.map