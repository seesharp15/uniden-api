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
import { ArgumentError, ProtocolError } from "./errors.js";
import { parseXml, xmlDocumentEnd, type XmlNode } from "./xml.js";

/**
 * The radio's receive buffer, CR included. A 257-byte frame overflows on the CR, so the radio
 * never sees end-of-line, never replies, and the link is wedged until it is reopened. 258 bytes
 * and more get `ERR`. Measured on the SDS100, firmware 1.23.15, 2026-09-29.
 */
export const MAX_COMMAND_BYTES = 256;

const CR = 13;
const LF = 10;
const TAB = 9;
const COMMAND_NAME = /^[A-Za-z][A-Za-z0-9]{2}$/;
const REPLY_IDENT = /^[A-Za-z][A-Za-z0-9]{1,15}$/;

/** Latin-1, byte for byte. Not TextDecoder("latin1"), which the Encoding standard maps to Windows-1252. */
export function decodeLatin1(bytes: Uint8Array): string {
  let text = "";
  for (let at = 0; at < bytes.length; at += 8192) {
    text += String.fromCharCode(...bytes.subarray(at, at + 8192));
  }
  return text;
}

/** Latin-1 encoder; characters above 0xFF are refused. */
export function encodeLatin1(text: string): Uint8Array {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code > 0xff) throw new ArgumentError("encode", `character U+${code.toString(16).toUpperCase()} cannot be sent; the radio speaks Latin-1`, text[i]);
    out[i] = code;
  }
  return out;
}

export interface EncodeOptions {
  /** Allow Latin-1 bytes 0xA0-0xFF in parameters (menu text can carry them); default printable ASCII only. */
  allowLatin1?: boolean;
}

/**
 * Builds a command frame: `NAME,field,field\r`. Refuses commas, CR, LF and NUL inside a field
 * (MSV uses tabs where a value needs a comma), refuses anything over the radio's buffer, and
 * refuses non-printable bytes. Lower-case names (`cdb`, `rdc`) are commands of their own.
 */
export function encodeCommand(name: string, parameters: readonly (string | number)[] = [], options: EncodeOptions = {}): Uint8Array {
  if (!COMMAND_NAME.test(name)) throw new ArgumentError(name, "a command name is three letters or digits, case preserved");
  const values: string[] = [];
  for (const p of parameters) {
    const value = String(p);
    if (/[,\r\n\0]/.test(value)) throw new ArgumentError(name, "a parameter may not contain a comma, CR, LF or NUL; MSV takes a tab where a value needs a comma", value);
    const bad = options.allowLatin1 ? /[^\x20-\x7e\xa0-\xff\t]/ : /[^\x20-\x7e\t]/;
    if (bad.test(value)) throw new ArgumentError(name, "a parameter must be printable text (0x20-0x7E), or a tab where MSV needs a comma", value);
    values.push(value);
  }
  return encodeLine([name, ...values].join(","));
}

/** Encodes one raw line (no validation of its shape) with the buffer guard. */
export function encodeLine(line: string): Uint8Array {
  const frame = encodeLatin1(line + "\r");
  if (frame.length > MAX_COMMAND_BYTES) {
    throw new ArgumentError(
      line.slice(0, 3),
      `the frame is ${frame.length} bytes; the radio's receive buffer holds ${MAX_COMMAND_BYTES} including the CR, and at exactly ${MAX_COMMAND_BYTES + 1} the CR is the byte that overflows, so the radio never replies and the link must be reopened`,
    );
  }
  return frame;
}

/**
 * The HomePatrol layer's checksum: the decimal sum of every byte before it, tabs included.
 * `AUF\tERR\t` sums to 471, which is what the SDS100 answers to a bare `AUF`.
 */
export function tabChecksum(prefix: Uint8Array): number {
  let sum = 0;
  for (const b of prefix) sum += b;
  // the HomePatrol spec's "2 byte" checksum: long AUF DATA replies wrap (measured on an SDS100, 2026-10-05)
  return sum % 65536;
}

/** Builds a HomePatrol-layer frame: `CMD\targ\t...\t<sum>\r`. */
export function encodeTabCommand(fields: readonly string[]): Uint8Array {
  if (!fields.length || !COMMAND_NAME.test(fields[0] as string)) throw new ArgumentError(fields[0] ?? "", "a tab-layer command starts with a three-character name");
  for (const f of fields) {
    if (/[\t\r\n\0]/.test(f)) throw new ArgumentError(fields[0] as string, "a tab-layer field may not contain a tab, CR, LF or NUL", f);
  }
  const prefix = encodeLatin1(fields.join("\t") + "\t");
  return encodeLine(decodeLatin1(prefix) + String(tabChecksum(prefix)));
}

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
export function replyClass(frame: Frame): ReplyClass {
  if (frame.command === "ERR") return "ERR";
  if (frame.command === "NG") return "NG";
  const first = frame.fields[0];
  if (first === "OK") return "CMD,OK";
  if (first === "ERR") return "CMD,ERR";
  if (first === "NG") return "CMD,NG";
  return "data";
}

export function isErrorFrame(frame: Frame): boolean {
  const c = replyClass(frame);
  return c === "ERR" || c === "NG" || c === "CMD,ERR" || c === "CMD,NG";
}

/**
 * One frame the decoder could not read. Its bytes are consumed, so decoding continues; the
 * connection decides whether the pending request fails.
 */
export class FrameError extends ProtocolError {
  readonly raw: Uint8Array;
  /** A line that starts with no command name: no request's reply, so it fails none. */
  readonly fragment: boolean;
  constructor(message: string, raw: Uint8Array, options: { fragment?: boolean } = {}) {
    super(`${message}; received ${describeBytes(raw)}`, decodeLatin1(raw));
    this.raw = raw;
    this.fragment = options.fragment ?? false;
  }
}

export function describeBytes(raw: Uint8Array, limit = 48): string {
  const excerpt = Array.from(raw.subarray(0, limit));
  const hex = excerpt.map((b) => b.toString(16).padStart(2, "0")).join(" ");
  const text = excerpt.map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : ".")).join("");
  return `${raw.length} bytes ${hex}${raw.length > limit ? "…" : ""} (${text})`;
}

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
export class FrameDecoder {
  private buffer = new Uint8Array(0);
  private readonly binary = new Map<string, number>();
  /** The next `length` bytes are one raw payload (FRX: a card file, with no header). */
  private raw: { command: string; length: number } | null = null;
  private xmlHeader: { command: string; raw: Uint8Array } | null = null;
  private readonly maxFrameBytes: number;

  constructor(options: DecoderOptions = {}) {
    this.maxFrameBytes = options.maxFrameBytes ?? 4 * 1024 * 1024;
  }

  /** Bytes held back, waiting for a terminator or the rest of a document. */
  get pending(): number {
    return this.buffer.length + (this.xmlHeader?.raw.length ?? 0);
  }

  /** Declares that replies to `command` carry a fixed-length binary payload after `command,`. */
  configureBinary(command: string, length: number | null): void {
    if (length === null) this.binary.delete(command);
    else {
      if (!Number.isInteger(length) || length < 1 || length > this.maxFrameBytes - 16) throw new ArgumentError(command, "invalid binary payload length");
      this.binary.set(command, length);
    }
  }

  /**
   * Takes the next `length` bytes, whatever they hold, as one frame named `command` (kind binary).
   * FRX sends a file's bytes with no header and the file's own CR and LF inside, so it cannot be read
   * by line; the SUM=XXXX line after it is read as a frame named SUM.
   */
  expectRaw(command: string, length: number): void {
    if (!Number.isInteger(length) || length < 0 || length > this.maxFrameBytes) throw new ArgumentError(command, "invalid raw payload length");
    this.raw = { command, length };
  }

  /** Drops everything held back (after a reconnect). */
  reset(): void {
    this.buffer = new Uint8Array(0);
    this.xmlHeader = null;
    this.raw = null;
  }

  feed(chunk: Uint8Array): DecodeResult {
    if (chunk.length) {
      const merged = new Uint8Array(this.buffer.length + chunk.length);
      merged.set(this.buffer);
      merged.set(chunk, this.buffer.length);
      this.buffer = merged;
    }
    if (this.pending > this.maxFrameBytes) {
      this.reset();
      throw new ProtocolError(`more than ${this.maxFrameBytes} bytes without a complete frame`);
    }
    const frames: Frame[] = [];
    const errors: FrameError[] = [];
    for (;;) {
      if (this.xmlHeader) {
        const text = decodeLatin1(this.buffer);
        let end: number;
        try {
          end = xmlDocumentEnd(text);
        } catch (e) {
          const header = this.xmlHeader;
          this.xmlHeader = null;
          const bad = this.consume(this.buffer.length);
          errors.push(new FrameError(`malformed ${header.command} XML: ${(e as Error).message}`, concat(header.raw, bad)));
          continue;
        }
        if (end < 0) break;
        const payload = this.consume(end);
        const header = this.xmlHeader;
        this.xmlHeader = null;
        const raw = concat(header.raw, payload);
        try {
          const xml = parseXml(decodeLatin1(payload).replace(/^[\r\n\t ]+/, ""));
          frames.push({ command: header.command, fields: ["<XML>"], raw, kind: "xml", xml });
        } catch (e) {
          errors.push(new FrameError(`malformed ${header.command} XML: ${(e as Error).message}`, raw));
        }
        continue;
      }
      if (this.raw) {
        if (this.buffer.length < this.raw.length) break;
        const payload = this.consume(this.raw.length);
        frames.push({ command: this.raw.command, fields: [], raw: payload, kind: "binary", binary: payload });
        this.raw = null;
        continue;
      }
      if (!this.buffer.length) break;
      const first = this.buffer[0];
      if (first === CR || first === LF) {
        this.consume(1);
        continue;
      }
      const bin = this.matchBinary();
      if (bin === "wait") break;
      if (bin !== null) {
        frames.push(bin);
        continue;
      }
      const end = this.buffer.findIndex((b) => b === CR || b === LF);
      if (end < 0) break;
      const raw = this.consume(end + 1);
      const line = decodeLatin1(raw.subarray(0, end));
      // the checksum line after a file sent or received (FRX, FTX): SUM=XXXX
      if (/^SUM=[0-9A-Fa-f]+$/.test(line)) {
        frames.push({ command: "SUM", fields: [line.slice(4)], raw, kind: "text" });
        continue;
      }
      let fields = line.split(",");
      let ident = fields[0] as string;
      let kind: FrameKind = "text";
      let checksumOk: boolean | undefined;
      if (!REPLY_IDENT.test(ident) && line.includes("\t")) {
        // The tab layer: tried only after comma framing fails, so STS (comma-framed, with tabs
        // standing in for commas inside its text) is never mistaken for it.
        fields = line.split("\t");
        ident = fields[0] as string;
        kind = "tab";
        const last = fields[fields.length - 1] as string;
        if (fields.length > 1 && /^\d+$/.test(last)) {
          const lastTab = raw.lastIndexOf(TAB);
          checksumOk = tabChecksum(raw.subarray(0, lastTab + 1)) === Number(last);
        }
      }
      if (!REPLY_IDENT.test(ident)) {
        errors.push(new FrameError(`invalid reply identifier ${JSON.stringify(ident)}: a frame starts with the command's name, so this is a fragment split early or a binary payload sent without configured framing`, raw, { fragment: true }));
        continue;
      }
      const rest = fields.slice(1);
      if (kind === "text" && rest[0] === "<XML>") {
        this.xmlHeader = { command: ident, raw };
        continue;
      }
      const frame: Frame = { command: ident, fields: rest, raw, kind };
      if (checksumOk !== undefined) frame.checksumOk = checksumOk;
      frames.push(frame);
    }
    return { frames, errors };
  }

  private matchBinary(): Frame | "wait" | null {
    for (const [command, length] of this.binary) {
      const prefix = encodeLatin1(command + ",");
      if (this.buffer.length < prefix.length) continue;
      let same = true;
      for (let i = 0; i < prefix.length; i++) {
        if (this.buffer[i] !== prefix[i]) {
          same = false;
          break;
        }
      }
      if (!same) continue;
      const peek = decodeLatin1(this.buffer.subarray(prefix.length, prefix.length + 4));
      if (peek.length && /^(ERR|NG)([\r\n,]|$)/.test(peek)) return null; // an error reply is text, not a payload
      const end = prefix.length + length;
      if (this.buffer.length <= end) return "wait";
      const terminator = this.buffer[end];
      if (terminator !== CR && terminator !== LF) {
        const bad = this.consume(end + 1);
        throw new FrameError("binary reply length or terminator mismatch", bad);
      }
      const raw = this.consume(end + 1);
      return { command, fields: [], raw, kind: "binary", binary: raw.subarray(prefix.length, end) };
    }
    return null;
  }

  private consume(n: number): Uint8Array {
    const out = this.buffer.slice(0, n);
    this.buffer = this.buffer.slice(n);
    return out;
  }
}

function concat(a: Uint8Array, b: Uint8Array): Uint8Array {
  const out = new Uint8Array(a.length + b.length);
  out.set(a);
  out.set(b, a.length);
  return out;
}
