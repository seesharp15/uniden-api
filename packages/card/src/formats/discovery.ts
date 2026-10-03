/**
 * `discvery.cfg` (sic, FS2 p.3) holds the Discovery sessions (FS2 p.44); each discovery run writes a
 * `summary.log` and a `detail.log` under `discovery/` (FS2 p.50-52).
 */
import { headerRecords, splitHeader } from "../card/header.js";
import { CARD_EOL, isPrintableAscii } from "../card/text.js";
import { getField, newRecord, setField, type Choice, type ColumnSpec, type RecordSchema } from "./columns.js";
import * as E from "./enums.js";
import { parseTabDocument, serializeTabDocument, type TabDocument, type TabRecord } from "./tab.js";

const en = (key: string, label: string, choices: readonly Choice[], def: string): ColumnSpec => ({ key, label, kind: "enum", owner: "user", choices, default: def });
const reserve = (key: string): ColumnSpec => ({ key, label: "", kind: "reserve", owner: "system", default: "" });
const raw = (key: string, label: string): ColumnSpec => ({ key, label, kind: "raw", owner: "system", default: "" });

/** FS2 p.44: a session name is at most 32 characters. */
export const MAX_DISCOVERY_NAME_LENGTH = 32;

/** FS2 p.44: 12 fields. */
export const CONV_DISCOVERY: RecordSchema = {
  tag: "ConvDiscovery",
  columns: [
    reserve("reserve1"),
    { key: "name", label: "Name", kind: "text", owner: "user", max: MAX_DISCOVERY_NAME_LENGTH },
    { key: "lower", label: "Lower", kind: "freq", owner: "user", default: "25000000" },
    { key: "upper", label: "Upper", kind: "freq", owner: "user", default: "27999999" },
    en("modulation", "Modulation", E.MODULATIONS, "AUTO"),
    en("step", "Step", E.SEARCH_STEPS, "Auto"),
    en("delay", "Delay (s)", E.DISCOVERY_DELAYS, "2"),
    en("logging", "Logging", E.DISCOVERY_LOGGING, "All"),
    en("compareDb", "Compare to Database", E.ON_OFF, "On"),
    en("duration", "Record Duration", E.DISCOVERY_DURATIONS, "30"),
    en("timeOut", "Time-Out Timer", E.DISCOVERY_TIMEOUTS, "0"),
    en("autoStore", "Auto Store", E.ON_OFF, "Off"),
  ],
};

/**
 * FS2 p.44: 14 fields. Fields 7-12 are set by the scanner; a PC application writes them back
 * unchanged and leaves them empty in a session it creates.
 */
export const TRUNK_DISCOVERY: RecordSchema = {
  tag: "TrunkDiscovery",
  columns: [
    reserve("reserve1"),
    { key: "name", label: "Name", kind: "text", owner: "user", max: MAX_DISCOVERY_NAME_LENGTH },
    en("delay", "Delay (s)", E.DISCOVERY_DELAYS, "2"),
    en("logging", "Logging", E.DISCOVERY_LOGGING, "All"),
    en("compareDb", "Compare to Database", E.ON_OFF, "On"),
    en("duration", "Record Duration", E.DISCOVERY_DURATIONS, "30"),
    raw("favoritesListName", "Favorites List"),
    raw("systemName", "System"),
    raw("trunkId", "Trunk Id"),
    raw("systemType", "System Type"),
    raw("siteId", "Site Id"),
    raw("siteName", "Site"),
    en("timeOut", "Time-Out Timer", E.DISCOVERY_TIMEOUTS, "0"),
    en("autoStore", "Auto Store", E.ON_OFF, "Off"),
  ],
};

export const DISCOVERY_SCHEMAS: Readonly<Record<string, RecordSchema>> = { ConvDiscovery: CONV_DISCOVERY, TrunkDiscovery: TRUNK_DISCOVERY };

export interface DiscoveryFile {
  header: TabRecord[];
  records: TabRecord[];
  eol: TabDocument["eol"];
  trailingNewline: boolean;
}

export function parseDiscovery(text: string): DiscoveryFile {
  const doc = parseTabDocument(text);
  const { header, body } = splitHeader(doc);
  return { header, records: body, eol: doc.eol, trailingNewline: doc.trailingNewline };
}

export function serializeDiscovery(d: DiscoveryFile): string {
  return serializeTabDocument({ records: [...d.header, ...d.records], eol: d.eol, trailingNewline: d.trailingNewline });
}

export function newDiscovery(): DiscoveryFile {
  return { header: headerRecords(), records: [], eol: CARD_EOL, trailingNewline: true };
}

function discoverySchema(tag: string): RecordSchema {
  const s = DISCOVERY_SCHEMAS[tag];
  if (!s) throw new Error(`Not a discovery session row: ${tag}`);
  return s;
}

/** A new session row. For a trunk session the scanner-owned fields 7-12 are left empty (FS2 p.44). */
export function newDiscoveryRow(tag: "ConvDiscovery" | "TrunkDiscovery", values: Readonly<Record<string, string>> = {}): TabRecord {
  const rec = newRecord(discoverySchema(tag), values);
  if (tag === "TrunkDiscovery") for (const k of ["favoritesListName", "systemName", "trunkId", "systemType", "siteId", "siteName"]) setField(rec, TRUNK_DISCOVERY, k, "");
  return rec;
}

export const discoveryField = (rec: TabRecord, key: string): string => getField(rec, discoverySchema(rec.tag), key);
export const setDiscoveryField = (rec: TabRecord, key: string, value: string): void => {
  setField(rec, discoverySchema(rec.tag), key, value);
};

/** FS2 p.44: a session name is printable ASCII of at most 32 characters. */
export const isValidDiscoveryName = (name: string): boolean => name.length > 0 && name.length <= MAX_DISCOVERY_NAME_LENGTH && isPrintableAscii(name);

/* ------------------------------------------------------------------ discovery logs */

const cols = (keys: readonly string[]): ColumnSpec[] => keys.map((k) => raw(k, k));

/**
 * FS2 p.50: the first line of summary.log. Real files carry two more fields than the format box,
 * which match the session's Auto Store and name; they are kept as extra fields.
 */
export const RUN_INFO_C: RecordSchema = {
  tag: "RunInfo_C",
  columns: cols(["lat", "lon", "range", "lower", "upper", "modulation", "step", "delay", "logging", "compareDb", "duration", "timeOut"]),
};
export const RUN_INFO_T: RecordSchema = {
  tag: "RunInfo_T",
  columns: cols(["lat", "lon", "range", "delay", "logging", "compareDb", "duration", "favoritesListName", "systemName", "trunkId", "systemType", "siteId", "siteName", "timeOut"]),
};
/** FS2 p.51. */
export const SUMMARY_C_LOG: RecordSchema = { tag: "Summary_C_Log", columns: cols(["frequency", "audioOption", "modulation", "duration", "hits", "name", "type", "known", "avoid"]) };
export const SUMMARY_T_LOG: RecordSchema = { tag: "Summary_T_Log", columns: cols(["tgid", "audioMode", "duration", "hits", "name", "known", "avoid"]) };
/** FS2 p.52. Field 6 of Detail_T_Log is a reserve in the format box. */
export const DETAIL_C_LOG: RecordSchema = { tag: "Detail_C_Log", columns: cols(["time", "frequency", "audioOption", "modulation", "duration", "name", "type"]) };
export const DETAIL_T_LOG: RecordSchema = {
  tag: "Detail_T_Log",
  columns: cols(["time", "tgid", "audioMode", "duration", "unitId", "reserve1", "name", "subCode", "tdmaSlot"]),
};

export const LOG_SCHEMAS: Readonly<Record<string, RecordSchema>> = {
  RunInfo_C: RUN_INFO_C,
  RunInfo_T: RUN_INFO_T,
  Summary_C_Log: SUMMARY_C_LOG,
  Summary_T_Log: SUMMARY_T_LOG,
  Detail_C_Log: DETAIL_C_LOG,
  Detail_T_Log: DETAIL_T_LOG,
};

/** A field of a discovery log row by key; "" for a row type this package does not know. */
export function logField(rec: TabRecord, key: string): string {
  const s = LOG_SCHEMAS[rec.tag];
  return s ? getField(rec, s, key) : "";
}

/** A discovery log split into its run information and its hit rows. */
export interface DiscoveryLog {
  runInfo: TabRecord | undefined;
  rows: TabRecord[];
}

export function parseDiscoveryLog(text: string): DiscoveryLog {
  const { body } = splitHeader(parseTabDocument(text));
  const runInfo = body.find((r) => r.tag === "RunInfo_C" || r.tag === "RunInfo_T");
  return { runInfo, rows: body.filter((r) => r !== runInfo) };
}
