/**
 * The records of a `.hpd` file, both a favorites list (`favorites_lists/f_nnnnnn.hpd`) and a
 * database state file (`HPDB/s_nnnnnn.hpd`): FS2 p.11-17. Column order is the specification's.
 *
 * The two variants share the grammar. A favorites list leaves MyId and ParentId empty (FS2 p.6) and
 * fills the per-user columns; a database file fills the ids and leaves the per-user columns blank.
 */
import type { Choice, ColumnOwner, ColumnSpec, RecordSchema } from "./columns.js";
import * as E from "./enums.js";

type Extra = Omit<ColumnSpec, "key" | "label" | "kind" | "owner">;

const id = (key: string, label: string): ColumnSpec => ({ key, label, kind: "id", owner: "system" });
const reserve = (key: string, def = ""): ColumnSpec => ({ key, label: "", kind: "reserve", owner: "system", default: def });
const text = (key: string, label: string, owner: ColumnOwner = "both"): ColumnSpec => ({ key, label, kind: "text", owner, max: 64 });
const en = (key: string, label: string, choices: readonly Choice[], def: string, owner: ColumnOwner = "user", extra: Extra = {}): ColumnSpec => ({
  key,
  label,
  kind: "enum",
  owner,
  choices,
  default: def,
  ...extra,
});
const int = (key: string, label: string, min: number, max: number, def: string, owner: ColumnOwner = "user"): ColumnSpec => ({
  key,
  label,
  kind: "int",
  owner,
  min,
  max,
  default: def,
});
const freq = (key: string, label: string): ColumnSpec => ({ key, label, kind: "freq", owner: "db", default: "0" });
const dec = (key: string, label: string, digits: number, def: string, min: number, max: number): ColumnSpec => ({
  key,
  label,
  kind: "decimal",
  owner: "db",
  digits,
  default: def,
  min,
  max,
});
const raw = (key: string, label: string, def: string, owner: ColumnOwner = "db"): ColumnSpec => ({ key, label, kind: "raw", owner, default: def });

/** Fields 1-6 of Conventional and Trunk (FS2 p.11). */
const systemHead = (): ColumnSpec[] => [
  id("myId", "Id"),
  id("parentId", "Parent"),
  text("name", "System Name"),
  en("avoid", "Avoid", E.AVOID, "Off"),
  reserve("reserve1"),
  en("systemType", "System Type", E.SYSTEM_TYPES, "Conventional", "db"),
];

/** FS2 p.8: digital waiting time, threshold mode, threshold level. */
const digitalCols = (): ColumnSpec[] => [
  int("digitalWaitingTime", "Digital Waiting Time (ms)", E.DIGITAL_WAITING_TIME.min, E.DIGITAL_WAITING_TIME.max, "400"),
  en("digitalThresholdMode", "Digital Threshold Mode", E.P25_THRESHOLD_MODES, "Auto"),
  en("digitalThresholdLevel", "Digital Threshold Level", E.P25_THRESHOLD_LEVELS, "8"),
];
const alertCols = (tones: readonly Choice[] = E.ALERT_TONES): ColumnSpec[] => [
  en("alertTone", "Alert Tone", tones, "Off"),
  en("alertVolume", "Alert Volume", E.ALERT_VOLUMES, "Auto"),
];
const lightCols = (): ColumnSpec[] => [en("alertColor", "Alert Light", E.ALERT_COLORS, "Off"), en("alertPattern", "Alert Pattern", E.ALERT_PATTERNS, "On")];
/** FS2 p.7, p.13: latitude and longitude in decimal degrees (6 places), range in miles (1 place). */
const locationCols = (): ColumnSpec[] => [
  dec("lat", "Latitude", 6, "0.000000", -90, 90),
  dec("lon", "Longitude", 6, "0.000000", -180, 180),
  dec("range", "Range (mi)", 1, "0.0", 0, 6000),
];

/** FS2 p.11: 14 fields. */
export const CONVENTIONAL: RecordSchema = {
  tag: "Conventional",
  columns: [
    ...systemHead(),
    en("quickKey", "Quick Key", E.QUICK_KEYS, "Off"),
    en("numberTag", "Number Tag", E.NUMBER_TAGS_99, "Off"),
    int("holdTime", "System Hold Time (s)", 0, 255, "0"),
    en("analogAgc", "Analog AGC", E.ON_OFF, "Off"),
    en("digitalAgc", "Digital AGC", E.ON_OFF, "Off"),
    ...digitalCols(),
  ],
};

/** FS2 p.11-12: 21 fields. Field 8 is the emergency alert tone, which also allows 0. */
export const TRUNK: RecordSchema = {
  tag: "Trunk",
  columns: [
    ...systemHead(),
    en("idSearch", "ID Search", E.ON_OFF, "Off"),
    ...alertCols(E.EMERGENCY_ALERT_TONES),
    en("statusBit", "Status Bit", E.STATUS_BITS, "Ignore"),
    raw("nac", "Reserve (NAC)", "Srch"),
    en("quickKey", "Quick Key", E.QUICK_KEYS, "Off"),
    en("numberTag", "Number Tag", E.NUMBER_TAGS_99, "Off"),
    int("holdTime", "Site Hold Time (s)", 0, 255, "0"),
    en("analogAgc", "Analog AGC", E.ON_OFF, "Off"),
    en("digitalAgc", "Digital AGC", E.ON_OFF, "Off"),
    en("endCode", "End Code", E.END_CODES, "Analog"),
    en("priorityIdScan", "Priority ID Scan", E.ON_OFF, "Off"),
    ...lightCols(),
    en("tgidFormat", "NXDN TGID Format", E.NXDN_TGID_TYPES, "NEXEDGE", "db"),
  ],
};

/** FS2 p.12: database files only. */
export const AREA_STATE: RecordSchema = { tag: "AreaState", columns: [id("myId", "Id"), id("stateId", "State")] };
export const AREA_COUNTY: RecordSchema = { tag: "AreaCounty", columns: [id("myId", "Id"), id("countyId", "County")] };

/** FS2 p.15: the department quick-key states of a system, 100 of them. */
export const DQKS_STATUS: RecordSchema = {
  tag: "DQKs_Status",
  columns: [
    id("myId", "Id"),
    ...Array.from({ length: 100 }, (_, i): ColumnSpec => en(`dqk${String(i).padStart(2, "0")}`, `Department QK ${String(i).padStart(2, "0")}`, E.ON_OFF, "On")),
  ],
};

/** FS2 p.12-13: block size codes B0-B7; all zero is a Type II system. */
export const FLEET_MAP: RecordSchema = {
  tag: "FleetMap",
  columns: [id("myId", "Id"), ...Array.from({ length: 8 }, (_, i) => en(`block${i}`, `Block ${i}`, E.FLEET_MAP_CODES, "0", "db"))],
};

/** FS2 p.13. */
export const UNIT_IDS: RecordSchema = {
  tag: "UnitIds",
  columns: [reserve("reserve1"), reserve("reserve2"), text("name", "Unit ID Name", "user"), int("unitId", "Unit ID", 1, 16777215, "1"), ...alertCols(), ...lightCols()],
};

/** FS2 p.13: up to 16 TGIDs per line; more take further lines. */
export const AVOID_TGIDS: RecordSchema = {
  tag: "AvoidTgids",
  columns: [id("myId", "Id")],
  variableTail: { kind: "tgid", label: "TGID", perLine: 16 },
};

/** FS2 p.13-14: 18 fields, plus P25 CCH Type for the SDS150 (V2.00). */
export const SITE: RecordSchema = {
  tag: "Site",
  columns: [
    id("myId", "Id"),
    id("parentId", "Parent"),
    text("name", "Site Name"),
    en("avoid", "Avoid", E.AVOID, "Off"),
    ...locationCols(),
    en("modulation", "Modulation", E.SITE_MODULATIONS, "AUTO", "db"),
    en("motBandType", "Motorola Band Type", E.MOT_BAND_TYPES, "Standard", "db"),
    en("edacsBandType", "EDACS Band Type", E.EDACS_BAND_TYPES, "Wide", "db"),
    en("locType", "Location Type", E.LOC_TYPES, "Circle", "db"),
    en("attenuator", "Attenuator", E.ON_OFF, "Off"),
    ...digitalCols(),
    en("quickKey", "Quick Key", E.QUICK_KEYS, "Off"),
    raw("nac", "NAC", "Srch"),
    en("filter", "Filter", E.FILTERS, "Global"),
    en("cchType", "P25 CCH Type", E.CCH_TYPES, "FDMA", "db", { extended: true }),
  ],
};

/** FS2 p.14-15: six segments of lower, upper, spacing, offset; used when the site's band type is Custom. */
export const BAND_PLAN_MOT: RecordSchema = {
  tag: "BandPlan_Mot",
  columns: [
    id("myId", "Id"),
    ...Array.from({ length: 6 }, (_, i): ColumnSpec[] => [
      freq(`lower${i}`, `Band ${i} Lower`),
      freq(`upper${i}`, `Band ${i} Upper`),
      int(`spacing${i}`, `Band ${i} Spacing (Hz)`, 5000, 100000, "25000", "db"),
      int(`offset${i}`, `Band ${i} Offset`, -1023, 1023, "0", "db"),
    ]).flat(),
  ],
};

/** FS2 p.15: sixteen base and spacing pairs (ids 0-F); omitted when no band plan is set. */
export const BAND_PLAN_P25: RecordSchema = {
  tag: "BandPlan_P25",
  columns: [
    id("myId", "Id"),
    ...Array.from({ length: 16 }, (_, i): ColumnSpec[] => [
      freq(`base${i}`, `Band ${i.toString(16).toUpperCase()} Base`),
      int(`spacing${i}`, `Band ${i.toString(16).toUpperCase()} Spacing (Hz)`, 0, 128000, "0", "db"),
    ]).flat(),
  ],
};

/** FS2 p.14: a location rectangle of a site or department (location type Rectangles). */
export const RECTANGLE: RecordSchema = {
  tag: "Rectangle",
  columns: [
    id("myId", "Id"),
    dec("lat1", "Latitude 1", 6, "0.000000", -90, 90),
    dec("lon1", "Longitude 1", 6, "0.000000", -180, 180),
    dec("lat2", "Latitude 2", 6, "0.000000", -90, 90),
    dec("lon2", "Longitude 2", 6, "0.000000", -180, 180),
  ],
};

/** FS2 p.17: MyId is always `TFreqId=0` in the database (empty in favorites); Avoid is always Off. */
export const T_FREQ: RecordSchema = {
  tag: "T-Freq",
  columns: [
    id("myId", "Id"),
    id("parentId", "Parent"),
    reserve("reserve1"),
    reserve("avoid", "Off"),
    freq("frequency", "Frequency"),
    int("lcn", "LCN", 0, 4094, "0", "db"),
    { key: "subCode", label: "Color Code / RAN / Area", kind: "subCode", owner: "db", default: "Srch" },
  ],
};

/** FS2 p.15-16: 10 fields; Filter is for conventional departments only. */
export const C_GROUP: RecordSchema = {
  tag: "C-Group",
  columns: [
    id("myId", "Id"),
    id("parentId", "Parent"),
    text("name", "Department Name"),
    en("avoid", "Avoid", E.AVOID, "Off"),
    ...locationCols(),
    en("locType", "Location Type", E.LOC_TYPES, "Circle", "db"),
    en("quickKey", "Quick Key", E.QUICK_KEYS, "Off"),
    en("filter", "Filter", E.FILTERS, "Global"),
  ],
};

/** FS2 p.15-16: 9 fields. */
export const T_GROUP: RecordSchema = {
  tag: "T-Group",
  columns: [
    id("myId", "Id"),
    id("parentId", "Parent"),
    text("name", "Department Name"),
    en("avoid", "Avoid", E.AVOID, "Off"),
    ...locationCols(),
    en("locType", "Location Type", E.LOC_TYPES, "Circle", "db"),
    en("quickKey", "Quick Key", E.QUICK_KEYS, "Off"),
  ],
};

/** FS2 p.16: 17 fields. */
export const C_FREQ: RecordSchema = {
  tag: "C-Freq",
  columns: [
    id("myId", "Id"),
    id("parentId", "Parent"),
    text("name", "Channel Name"),
    en("avoid", "Avoid", E.AVOID, "Off"),
    freq("frequency", "Frequency"),
    en("modulation", "Modulation", E.CHANNEL_MODULATIONS, "AUTO", "db"),
    { key: "audioOption", label: "Audio Option", kind: "audioOption", owner: "db", default: "" },
    en("serviceType", "Service Type", E.SERVICE_TYPES, E.DEFAULT_USER_SERVICE_TYPE, "db"),
    en("attenuator", "Attenuator", E.ON_OFF, "Off"),
    en("delay", "Delay (s)", E.DELAYS, "2"),
    en("volumeOffset", "Volume Offset", E.VOLUME_OFFSETS, "0"),
    ...alertCols(),
    ...lightCols(),
    en("numberTag", "Number Tag", E.NUMBER_TAGS_999, "Off"),
    en("priority", "Priority Channel", E.ON_OFF, "Off"),
  ],
};

/** FS2 p.16-17: 16 fields. */
export const TGID: RecordSchema = {
  tag: "TGID",
  columns: [
    id("myId", "Id"),
    id("parentId", "Parent"),
    text("name", "Channel Name"),
    en("avoid", "Avoid", E.AVOID, "Off"),
    { key: "tgid", label: "TGID", kind: "tgid", owner: "db", default: "1" },
    en("audioType", "Audio Type", E.AUDIO_TYPES, "ALL", "db"),
    en("serviceType", "Service Type", E.SERVICE_TYPES, E.DEFAULT_USER_SERVICE_TYPE, "db"),
    en("delay", "Delay (s)", E.DELAYS, "2"),
    en("volumeOffset", "Volume Offset", E.VOLUME_OFFSETS, "0"),
    ...alertCols(),
    ...lightCols(),
    en("numberTag", "Number Tag", E.NUMBER_TAGS_999, "Off"),
    en("priority", "Priority Channel", E.ON_OFF, "Off"),
    en("tdmaSlot", "TDMA Slot", E.TDMA_SLOTS, "Any", "db"),
  ],
};

export const HPD_SCHEMAS: Readonly<Record<string, RecordSchema>> = {
  Conventional: CONVENTIONAL,
  Trunk: TRUNK,
  AreaState: AREA_STATE,
  AreaCounty: AREA_COUNTY,
  DQKs_Status: DQKS_STATUS,
  FleetMap: FLEET_MAP,
  UnitIds: UNIT_IDS,
  AvoidTgids: AVOID_TGIDS,
  Site: SITE,
  BandPlan_Mot: BAND_PLAN_MOT,
  BandPlan_P25: BAND_PLAN_P25,
  Rectangle: RECTANGLE,
  "T-Freq": T_FREQ,
  "C-Group": C_GROUP,
  "C-Freq": C_FREQ,
  "T-Group": T_GROUP,
  TGID,
};

export const HPD_TAGS: readonly string[] = Object.keys(HPD_SCHEMAS);
export const hpdSchemaFor = (tag: string): RecordSchema | undefined => HPD_SCHEMAS[tag];
