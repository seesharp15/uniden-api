/**
 * `profile.cfg` (FS2 p.19-28). Records are kept in file order; typed access goes through the
 * section schemas. Unknown sections and extra columns survive a read and write unchanged.
 */
import { headerRecords, splitHeader } from "../card/header.js";
import { CARD_EOL } from "../card/text.js";
import { getField, newRecord, setField, type LayoutOptions, type RecordSchema } from "./columns.js";
import { productNameOf, type TargetFamily } from "./enums.js";
import { PROFILE_SCHEMAS, PROFILE_SECTION_ORDER, SINGLE_ROW_SECTIONS } from "./profile-schema.js";
import { parseTabDocument, serializeTabDocument, type TabDocument, type TabRecord } from "./tab.js";

export interface ProfileFile {
  header: TabRecord[];
  records: TabRecord[];
  eol: TabDocument["eol"];
  trailingNewline: boolean;
}

export function parseProfile(text: string): ProfileFile {
  const doc = parseTabDocument(text);
  const { header, body } = splitHeader(doc);
  return { header, records: body, eol: doc.eol, trailingNewline: doc.trailingNewline };
}

export function serializeProfile(p: ProfileFile): string {
  return serializeTabDocument({ records: [...p.header, ...p.records], eol: p.eol, trailingNewline: p.trailingNewline });
}

export function profileSchema(tag: string): RecordSchema {
  const s = PROFILE_SCHEMAS[tag];
  if (!s) throw new Error(`Unknown profile section ${tag}`);
  return s;
}

/* ------------------------------------------------------------------ the multi-row defaults */

/** The ten custom search ranges real SDS100 files carry by default, in Hz (LimitSearch, FS2 p.25). */
export const DEFAULT_LIMIT_SEARCH_RANGES: readonly (readonly [number, number])[] = [
  [25000000, 27999999],
  [28000000, 29699999],
  [29700000, 49999999],
  [50000000, 53999999],
  [137000000, 143999999],
  [144000000, 147999999],
  [406000000, 419999999],
  [420000000, 449999999],
  [450000000, 469999999],
  [806000000, 960000000],
];

/**
 * Modulation and step of BandId 1-31 as real SDS100 files carry them (BandDefault, FS2 p.28). The
 * specification does not say which band each id is; the order matches the frequency bands in
 * `FREQUENCY_BANDS`.
 */
export const DEFAULT_BAND_SETTINGS: readonly (readonly [string, string])[] = [
  ["AM", "5000"],
  ["AM", "5000"],
  ["AM", "5000"],
  ["NFM", "20000"],
  ["NFM", "10000"],
  ["NFM", "20000"],
  ["WFM", "50000"],
  ["FM", "5000"],
  ["WFM", "50000"],
  ["FMB", "100000"],
  ["AM", "8333"],
  ["NFM", "12500"],
  ["NFM", "5000"],
  ["NFM", "12500"],
  ["NFM", "5000"],
  ["NFM", "12500"],
  ["WFM", "50000"],
  ["NFM", "20000"],
  ["AM", "25000"],
  ["NFM", "12500"],
  ["NFM", "12500"],
  ["NFM", "12500"],
  ["NFM", "12500"],
  ["NFM", "12500"],
  ["NFM", "12500"],
  ["NFM", "6250"],
  ["NFM", "6250"],
  ["NFM", "12500"],
  ["NFM", "12500"],
  ["NFM", "12500"],
  ["NFM", "25000"],
];

/**
 * A new profile for a model family, built from the section defaults: every single-row section, the
 * five SAME groups, the ten custom searches, the 32 Tone-Out channels, the ten custom waterfall
 * bands and the 31 band defaults, in section order. No display customisation rows are written.
 */
// UNVERIFIED: re-derive from FS2 p.19
// The specification does not say which sections a profile may leave out, and a profile built here
// has not been loaded on a radio. Display customisation (DispOptItems, DispColors) is left out.
export function newProfile(family: TargetFamily, opts: LayoutOptions = {}): ProfileFile {
  const records: TabRecord[] = [];
  const row = (tag: string, values: Readonly<Record<string, string>> = {}): void => {
    records.push(newRecord(profileSchema(tag), values, opts));
  };
  for (const tag of PROFILE_SECTION_ORDER) {
    switch (tag) {
      case "ProductName":
        row(tag, { model: productNameOf(family) });
        break;
      case "WxSameList":
        for (let i = 1; i <= 5; i++) row(tag, { sameId: `SameId=${i}`, name: `SAME ${i - 1}` });
        break;
      case "LimitSearch":
        DEFAULT_LIMIT_SEARCH_RANGES.forEach(([lower, upper], i) => {
          row(tag, { srchId: `SrchId=${i + 1}`, name: `Custom ${i}`, lower: String(lower), upper: String(upper) });
        });
        break;
      case "ToneOut":
        for (let i = 0; i < 32; i++) row(tag, { toneOutId: `ToneOutId=${i + 1}`, name: `Tone-Out ${i}`, frequency: String(137000000 + i * 1000000) });
        break;
      case "CustomWfBand":
        for (let i = 0; i < 10; i++) row(tag, { cwfBandId: `CWFBandId=${i + 1}`, name: `WF Custom Band ${i}` });
        break;
      case "BandDefault":
        DEFAULT_BAND_SETTINGS.forEach(([modulation, step], i) => {
          row(tag, { bandId: `BandId=${i + 1}`, modulation, step });
        });
        break;
      default:
        if (SINGLE_ROW_SECTIONS.has(tag)) row(tag);
    }
  }
  return { header: headerRecords(), records, eol: CARD_EOL, trailingNewline: true };
}

/** The model family a profile is for, from `ProductName` (FS2 p.19-20). */
export function profileFamily(p: ProfileFile): TargetFamily {
  const v = getProfileField(p, "ProductName", "model").toUpperCase();
  if (v.startsWith("SDS200")) return "SDS200";
  if (v.startsWith("SDS150")) return "SDS150";
  if (v.startsWith("SDS100")) return "SDS100";
  return "BCDx36HP";
}

export function sectionRows(p: ProfileFile, tag: string): TabRecord[] {
  return p.records.filter((r) => r.tag === tag);
}

export function sectionRow(p: ProfileFile, tag: string): TabRecord | undefined {
  return p.records.find((r) => r.tag === tag);
}

/** Inserts a record after the last record of its own or an earlier section. */
export function insertSectionRow(p: ProfileFile, rec: TabRecord): TabRecord {
  // DispOptItems and DispColors rows are interleaved per layout in real files: same rank
  const rank = (tag: string): number => {
    const i = PROFILE_SECTION_ORDER.indexOf(tag === "DispColors" ? "DispOptItems" : tag);
    return i < 0 ? Number.MAX_SAFE_INTEGER : i;
  };
  const r = rank(rec.tag);
  let at = p.records.length;
  for (let i = p.records.length - 1; i >= 0; i--) {
    if (rank(p.records[i]?.tag ?? "") <= r) {
      at = i + 1;
      break;
    }
    at = i;
  }
  p.records.splice(at, 0, rec);
  return rec;
}

export function ensureSectionRow(p: ProfileFile, tag: string): TabRecord {
  return sectionRow(p, tag) ?? insertSectionRow(p, newRecord(profileSchema(tag)));
}

/** A field of a single-row section; the column default when the section is missing. */
export function getProfileField(p: ProfileFile, tag: string, key: string): string {
  const rec = sectionRow(p, tag);
  const schema = profileSchema(tag);
  if (!rec) return schema.columns.find((c) => c.key === key)?.default ?? "";
  return getField(rec, schema, key, { extended: true });
}

/** Sets a field of a single-row section, adding the section when it is missing. */
export function setProfileField(p: ProfileFile, tag: string, key: string, value: string): void {
  if (!SINGLE_ROW_SECTIONS.has(tag)) throw new Error(`${tag} is a multi-row section; set the field on its row`);
  setField(ensureSectionRow(p, tag), profileSchema(tag), key, value, { extended: true });
}

export function getRowField(rec: TabRecord, key: string): string {
  return getField(rec, profileSchema(rec.tag), key, { extended: true });
}

export function setRowField(rec: TabRecord, key: string, value: string): void {
  setField(rec, profileSchema(rec.tag), key, value, { extended: true });
}

/** The rows of an id-keyed section (`LimitSearch SrchId=n`, `ToneOut ToneOutId=n`, ...) by id. */
export function keyedRows(p: ProfileFile, tag: string): Map<number, TabRecord> {
  const out = new Map<number, TabRecord>();
  for (const r of sectionRows(p, tag)) {
    const m = /=(\d+)$/.exec(r.fields[0] ?? "");
    if (m) out.set(Number(m[1]), r);
  }
  return out;
}

/** The frequencies of AvoidFreqs or IfxFreqs, 16 per line (FS2 p.28). */
export function getFrequencyList(p: ProfileFile, tag: "AvoidFreqs" | "IfxFreqs"): number[] {
  const out: number[] = [];
  for (const r of sectionRows(p, tag)) for (const f of r.fields.slice(1)) if (/^\d+$/.test(f)) out.push(Number(f));
  return out;
}

/** Replaces AvoidFreqs or IfxFreqs: sorted, unique, 16 per line, the last line padded with empty fields. */
export function setFrequencyList(p: ProfileFile, tag: "AvoidFreqs" | "IfxFreqs", freqs: readonly number[]): void {
  const sorted = [...new Set(freqs)].sort((a, b) => a - b);
  p.records = p.records.filter((r) => r.tag !== tag);
  for (let i = 0; i < sorted.length; i += 16) {
    const chunk = sorted.slice(i, i + 16).map(String);
    while (chunk.length < 16) chunk.push("");
    insertSectionRow(p, { tag, fields: ["", ...chunk] });
  }
}

/** Saved locations (InterestingLocation rows, FS2 p.22). */
export function getInterestingLocations(p: ProfileFile): TabRecord[] {
  return sectionRows(p, "InterestingLocation");
}

export function setInterestingLocations(p: ProfileFile, rows: readonly TabRecord[]): void {
  p.records = p.records.filter((r) => r.tag !== "InterestingLocation");
  for (const r of rows) insertSectionRow(p, r);
}

const CUSTOM_SERVICE_KEYS = ["custom1", "custom2", "custom3", "custom4", "custom5", "custom6", "custom7", "custom8", "racingOfficials", "racingTeams"];

/** The enabled service type ids, from ServiceType (1-37) and CustomServiceType (208-217), FS2 p.22-23. */
export function enabledServiceTypes(p: ProfileFile): Set<number> {
  const out = new Set<number>();
  sectionRow(p, "ServiceType")?.fields.forEach((v, i) => {
    if (v === "On") out.add(i + 1);
  });
  sectionRow(p, "CustomServiceType")?.fields.forEach((v, i) => {
    if (v === "On") out.add(208 + i);
  });
  return out;
}

export function setServiceTypeEnabled(p: ProfileFile, id: number, on: boolean): void {
  const value = on ? "On" : "Off";
  if (id >= 208 && id <= 217) setProfileField(p, "CustomServiceType", CUSTOM_SERVICE_KEYS[id - 208] ?? "", value);
  else if (id >= 1 && id <= 37) setProfileField(p, "ServiceType", `st${id}`, value);
  else throw new Error(`No service type ${id}`);
}

export function currentLocation(p: ProfileFile): { lat: number; lon: number; range: number } {
  const n = (key: string): number => {
    const v = Number(getProfileField(p, "CurrentLocation", key));
    return Number.isFinite(v) ? v : 0;
  };
  return { lat: n("lat"), lon: n("lon"), range: n("range") };
}
