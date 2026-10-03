/**
 * The two header lines every data file starts with (FS2 p.6, p.10): `TargetModel` and
 * `FormatVersion`. Neither may be omitted.
 */
import type { TabDocument, TabRecord } from "../formats/tab.js";

/**
 * FS2 p.10: "BCD436HP/BCD536HP set BCDx36HP". The SDS models write the same value: the card layout
 * is inherited from the BCDx36HP (FS2 p.3), and real SDS100 files carry `BCDx36HP`.
 */
export const TARGET_MODEL = "BCDx36HP";

/** FS2 p.10 gives the form `x.xx`; real SDS100 and BCDx36HP files carry `1.00`. */
export const FORMAT_VERSION = "1.00";

export interface FileHeader {
  targetModel: string | undefined;
  formatVersion: string | undefined;
}

export function isHeaderTag(tag: string): boolean {
  return tag === "TargetModel" || tag === "FormatVersion";
}

/** The header records for a new file. */
export function headerRecords(): TabRecord[] {
  return [
    { tag: "TargetModel", fields: [TARGET_MODEL] },
    { tag: "FormatVersion", fields: [FORMAT_VERSION] },
  ];
}

/** Reads the header values from the leading header records, if present. */
export function readHeader(doc: TabDocument): FileHeader {
  let targetModel: string | undefined;
  let formatVersion: string | undefined;
  for (const r of doc.records) {
    if (!isHeaderTag(r.tag)) break;
    if (r.tag === "TargetModel") targetModel = r.fields[0];
    else formatVersion = r.fields[0];
  }
  return { targetModel, formatVersion };
}

/** Splits a document into its leading header records and the records after them. */
export function splitHeader(doc: TabDocument): { header: TabRecord[]; body: TabRecord[] } {
  let i = 0;
  while (i < doc.records.length && isHeaderTag(doc.records[i]?.tag ?? "")) i++;
  return { header: doc.records.slice(0, i), body: doc.records.slice(i) };
}

/** True when a file's text begins with both header lines, in order (FS2 p.10). */
export function hasHeaderLines(text: string): boolean {
  return /^TargetModel\t[^\r\n]*\r?\nFormatVersion\t/.test(text);
}
