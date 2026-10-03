/**
 * Column schemas: what each TAB field of a record means, so a record can be read and written by
 * column name rather than by position.
 */
import type { TabRecord } from "./tab.js";

export type ColumnKind =
  | "id" // an `xxId=n` identifier; empty in favorites lists (FS2 p.6)
  | "reserve" // written empty
  | "text" // a name tag: printable ASCII
  | "enum" // one of `choices`
  | "int" // an integer within [min, max]
  | "freq" // a frequency in Hz (FS2 p.6)
  | "decimal" // a decimal with fixed digits (latitude and longitude 6, range 1)
  | "tgid" // a talkgroup id string (depends on the system type, FS2 p.7-8)
  | "audioOption" // a C-Freq audio option (FS2 p.54)
  | "subCode" // a T-Freq color code, RAN or area (FS2 p.17)
  | "raw"; // anything, kept as is

/**
 * Who sets a column. FS2 p.11 has a legend for this that lost its colours in every published
 * version, so the split comes from which columns real HPDB files leave blank:
 * `db` columns are filled by the database, `user` columns are per-user settings the database
 * leaves blank, `both` are filled by both, `system` columns are ids and reserves.
 */
export type ColumnOwner = "db" | "user" | "both" | "system";

export interface Choice {
  /** the value written to the file */
  value: string;
  /** a label for a user interface */
  label: string;
}

export interface ColumnSpec {
  key: string;
  label: string;
  kind: ColumnKind;
  owner: ColumnOwner;
  /** the value a new record gets when nothing else is known */
  default?: string;
  choices?: readonly Choice[];
  min?: number;
  max?: number;
  /** decimal places for the "decimal" kind */
  digits?: number;
  /**
   * A column real files do not carry yet: FS2 V2.00 adds it for the SDS150. It is written only when
   * the extended layout is asked for.
   */
  extended?: boolean;
  help?: string;
}

export interface RecordSchema {
  tag: string;
  columns: ColumnSpec[];
  /** for records that end in a variable list (AvoidTgids, AvoidFreqs, display items) */
  variableTail?: { kind: ColumnKind; label: string; perLine: number };
}

export interface LayoutOptions {
  /** include columns marked `extended` (default false: the layout real files carry) */
  extended?: boolean;
}

export function activeColumns(schema: RecordSchema, opts: LayoutOptions = {}): ColumnSpec[] {
  return opts.extended ? schema.columns : schema.columns.filter((c) => !c.extended);
}

export function columnIndex(schema: RecordSchema, key: string, opts: LayoutOptions = {}): number {
  return activeColumns(schema, opts).findIndex((c) => c.key === key);
}

/** Reads a field by column key; "" when the record is shorter than the schema. */
export function getField(rec: TabRecord, schema: RecordSchema, key: string, opts: LayoutOptions = {}): string {
  const i = columnIndex(schema, key, opts);
  if (i < 0) throw new Error(`Unknown column ${key} for ${schema.tag}`);
  return rec.fields[i] ?? "";
}

/** Writes a field by column key, padding the record with empty fields when it is short. */
export function setField(rec: TabRecord, schema: RecordSchema, key: string, value: string, opts: LayoutOptions = {}): void {
  const i = columnIndex(schema, key, opts);
  if (i < 0) throw new Error(`Unknown column ${key} for ${schema.tag}`);
  while (rec.fields.length <= i) rec.fields.push("");
  rec.fields[i] = value;
}

/** A record with every active column set to its default ("" when it has none), then the given values. */
export function newRecord(schema: RecordSchema, values: Readonly<Record<string, string>> = {}, opts: LayoutOptions = {}): TabRecord {
  const fields = activeColumns(schema, opts).map((c) => values[c.key] ?? c.default ?? "");
  return { tag: schema.tag, fields };
}

/** The record as key/value pairs over the active columns, plus any fields past them. */
export function recordToObject(rec: TabRecord, schema: RecordSchema, opts: LayoutOptions = {}): { values: Record<string, string>; extra: string[] } {
  const cols = activeColumns(schema, opts);
  const values: Record<string, string> = {};
  cols.forEach((c, i) => {
    values[c.key] = rec.fields[i] ?? "";
  });
  return { values, extra: rec.fields.slice(cols.length) };
}

export function choiceLabel(spec: ColumnSpec, value: string): string {
  return spec.choices?.find((c) => c.value === value)?.label ?? value;
}

/** Whether a value is acceptable for a column: in its choices, in its integer range, and so on. Empty is accepted. */
export function isValidValue(spec: ColumnSpec, value: string): boolean {
  if (value === "") return true;
  switch (spec.kind) {
    case "enum":
      return spec.choices?.some((c) => c.value === value) ?? true;
    case "int": {
      if (!/^-?\d+$/.test(value)) return false;
      const n = Number(value);
      return (spec.min === undefined || n >= spec.min) && (spec.max === undefined || n <= spec.max);
    }
    case "freq":
      return /^\d+$/.test(value);
    case "decimal": {
      const n = Number(value);
      if (!Number.isFinite(n)) return false;
      return (spec.min === undefined || n >= spec.min) && (spec.max === undefined || n <= spec.max);
    }
    case "text":
      if (spec.max !== undefined && value.length > spec.max) return false;
      return /^[\x20-\x7e]*$/.test(value);
    case "id":
    case "reserve":
    case "tgid":
    case "audioOption":
    case "subCode":
    case "raw":
      return true;
  }
}
