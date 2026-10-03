/**
 * The record layer every card file shares: one line per record, a tag and its TAB-separated
 * fields (FS2 p.6). Fields are kept exactly as read so a parsed file can be written back unchanged.
 */
import { CARD_EOL, joinLines, splitLines, type Eol } from "../card/text.js";

export interface TabRecord {
  tag: string;
  fields: string[];
}

export interface TabDocument {
  records: TabRecord[];
  eol: Eol;
  trailingNewline: boolean;
}

export function parseRecordLine(line: string): TabRecord {
  const parts = line.split("\t");
  return { tag: parts[0] ?? "", fields: parts.slice(1) };
}

export function serializeRecord(rec: TabRecord): string {
  return rec.fields.length === 0 ? rec.tag : rec.tag + "\t" + rec.fields.join("\t");
}

export function parseTabDocument(text: string): TabDocument {
  const { lines, eol, trailingNewline } = splitLines(text);
  return { records: lines.map(parseRecordLine), eol, trailingNewline };
}

export function serializeTabDocument(doc: TabDocument): string {
  return joinLines(doc.records.map(serializeRecord), doc.eol, doc.trailingNewline);
}

/** A new document in the form this package writes: CR LF line endings and a final line ending. */
export function newTabDocument(records: TabRecord[] = []): TabDocument {
  return { records, eol: CARD_EOL, trailingNewline: true };
}

export function cloneRecord(rec: TabRecord): TabRecord {
  return { tag: rec.tag, fields: [...rec.fields] };
}

/** `StateId=6` gives 6; a bare number is read as is; anything unreadable is 0. */
export function idValue(cell: string | undefined): number {
  if (!cell) return 0;
  const n = Number(cell.includes("=") ? cell.slice(cell.indexOf("=") + 1) : cell);
  return Number.isFinite(n) ? n : 0;
}

/** Builds an id cell in the `xxId=nn` form the files use (FS2 p.6). */
export function idCell(keyword: string, n: number): string {
  return `${keyword}=${n}`;
}
