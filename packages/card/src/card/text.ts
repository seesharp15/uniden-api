/**
 * The text rules every card file follows. FS2 p.6: data files are ASCII; one line is one record, a
 * tag followed by TAB-separated parameters; a name tag is 0x20-0x7E and at most 64 characters.
 *
 * Citations `FS2 p.N` are pages of Uniden's "SDS100/150/200 File Specification" version 2.00.
 */

export type Eol = "\r\n" | "\n";

// UNVERIFIED: re-derive from FS2 p.6
// The specification names ASCII and TAB separators but no line ending. Real card files end every
// line with CR LF, and every file this package creates does the same.
export const CARD_EOL: Eol = "\r\n";

/** FS2 p.6: a name tag is at most 64 characters. */
export const MAX_NAME_LENGTH = 64;

export interface SplitResult {
  lines: string[];
  eol: Eol;
  trailingNewline: boolean;
}

/**
 * Splits a file into lines and remembers the line ending and whether the file ended with one, so a
 * parsed file can be written back byte for byte.
 */
export function splitLines(text: string): SplitResult {
  const eol: Eol = text.includes("\r\n") ? "\r\n" : "\n";
  const trailingNewline = text.endsWith(eol);
  const body = trailingNewline ? text.slice(0, text.length - eol.length) : text;
  if (body.length === 0 && !trailingNewline) return { lines: [], eol, trailingNewline };
  return { lines: body.split(eol), eol, trailingNewline };
}

/** Joins lines with the given ending; the inverse of {@link splitLines}. */
export function joinLines(lines: readonly string[], eol: Eol = CARD_EOL, trailingNewline = true): string {
  if (lines.length === 0) return "";
  return lines.join(eol) + (trailingNewline ? eol : "");
}

/** True when every character is printable ASCII (0x20-0x7E), the only characters a name may hold (FS2 p.6). */
export function isPrintableAscii(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x20 || c > 0x7e) return false;
  }
  return true;
}

/** True when `s` is a valid name tag: printable ASCII, at most `max` characters (FS2 p.6). */
export function isValidName(s: string, max = MAX_NAME_LENGTH): boolean {
  return s.length <= max && isPrintableAscii(s);
}

/**
 * The index of the first character a card file may not contain, or -1. A card file holds printable
 * ASCII plus TAB, CR and LF (FS2 p.6).
 */
export function firstInvalidCardChar(text: string): number {
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c === 0x09 || c === 0x0a || c === 0x0d) continue;
    if (c < 0x20 || c > 0x7e) return i;
  }
  return -1;
}

/** Best-effort conversion of any text to a name tag the scanner accepts: printable ASCII, at most `max` characters. */
export function toScannerName(s: string, max = MAX_NAME_LENGTH): string {
  const normalized = s.normalize("NFKD").replace(/[̀-ͯ]/g, "");
  let out = "";
  for (const ch of normalized) {
    const c = ch.charCodeAt(0);
    if (c >= 0x20 && c <= 0x7e) out += ch;
    else if (ch === "—" || ch === "–") out += "-";
    else if (ch === "‘" || ch === "’") out += "'";
    else if (ch === "“" || ch === "”") out += '"';
    else if (/\s/.test(ch)) out += " ";
  }
  out = out.replace(/\s+/g, " ").trim();
  return out.slice(0, max).trimEnd();
}

/**
 * The file-name form of a name, as the scanner builds file names from system names: the characters
 * `\ / : * ? " < > |` become `_`, and the result is cut to 64 characters (FS2 p.5).
 */
export function toFileSafeName(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, "_").slice(0, MAX_NAME_LENGTH);
}

/** Text to bytes, one byte per character (Latin-1). Card files are ASCII, so this is lossless for them. */
export function latin1ToBytes(s: string): Uint8Array {
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 0xff;
  return out;
}

/** Bytes to text, one character per byte (Latin-1), so any byte survives a read and write unchanged. */
export function bytesToLatin1(b: Uint8Array): string {
  let s = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < b.length; i += CHUNK) s += String.fromCharCode(...b.subarray(i, i + CHUNK));
  return s;
}
