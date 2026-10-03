/**
 * `profile.cfg`: every scanner setting, one record per section (FS2 p.19-28).
 *
 * FS2 gives value ranges but no defaults. The defaults below are the values real SDS100 files carry,
 * most of which look like factory settings; they are what {@link newProfile} writes.
 */
import type { Choice, ColumnSpec, RecordSchema } from "./columns.js";
import * as E from "./enums.js";

type Extra = Partial<Omit<ColumnSpec, "key" | "label" | "kind" | "owner">>;
const reserve = (key: string, def = ""): ColumnSpec => ({ key, label: "", kind: "reserve", owner: "system", default: def });
const en = (key: string, label: string, choices: readonly Choice[], def: string, extra: Extra = {}): ColumnSpec => ({
  key,
  label,
  kind: "enum",
  owner: "user",
  choices,
  default: def,
  ...extra,
});
const onOff = (key: string, label: string, def: "On" | "Off", extra: Extra = {}): ColumnSpec => en(key, label, E.ON_OFF, def, extra);
const int = (key: string, label: string, min: number, max: number, def: string): ColumnSpec => ({ key, label, kind: "int", owner: "user", min, max, default: def });
const text = (key: string, label: string, max = 64, def = ""): ColumnSpec => ({ key, label, kind: "text", owner: "user", max, default: def });
const freq = (key: string, label: string, def = "0"): ColumnSpec => ({ key, label, kind: "freq", owner: "user", default: def });
const raw = (key: string, label: string, def = ""): ColumnSpec => ({ key, label, kind: "raw", owner: "user", default: def });
const idCol = (key: string, label: string): ColumnSpec => ({ key, label, kind: "id", owner: "system" });
const latLon = (): ColumnSpec[] => [
  { key: "lat", label: "Latitude", kind: "decimal", owner: "user", digits: 6, default: "0.000000", min: -90, max: 90 },
  { key: "lon", label: "Longitude", kind: "decimal", owner: "user", digits: 6, default: "0.000000", min: -180, max: 180 },
];
const digitalCols = (): ColumnSpec[] => [
  onOff("analogAgc", "Analog AGC", "Off"),
  onOff("digitalAgc", "Digital AGC", "Off"),
  int("digitalWaitingTime", "Digital Waiting Time (ms)", 0, 1000, "400"),
  en("digitalThresholdMode", "Digital Threshold Mode", E.P25_THRESHOLD_MODES, "Auto"),
  en("digitalThresholdLevel", "Digital Threshold Level", E.P25_THRESHOLD_LEVELS, "8"),
];

const c = (value: string, label = value): Choice => ({ value, label });

/** FS2 p.24: backlight option lists. */
export const SQ_LIGHTS: readonly Choice[] = [c("Off"), c("5", "5 s"), c("10", "10 s"), c("15", "15 s"), c("OpenSquelch", "Open Squelch")];
export const KEY_LIGHTS: readonly Choice[] = [c("15", "15 s"), c("30", "30 s"), c("60", "60 s"), c("120", "120 s"), c("Infinite")];
export const DIMMER_MODES: readonly Choice[] = [c("Auto"), c("Manual")];
export const AUTO_POLARITIES: readonly Choice[] = [c("Auto+"), c("Auto-")];
export const MANUAL_LEVELS: readonly Choice[] = [c("Low"), c("Middle"), c("High")];
/** FS2 p.27: waterfall colour defaults as real files carry them. */
export const WF_COLOR_DEFAULTS: readonly string[] = ["000000", "0000ff", "84cae7", "ffff00", "ff0000", "00ff00"];

/* ------------------------------------------------------------------ single-row sections */

/** FS2 p.19-20. */
export const PRODUCT_NAME: RecordSchema = {
  tag: "ProductName",
  columns: [en("model", "Product", [c("SDS100"), c("SDS150"), c("SDS200"), c("BCDx36", "BCD436HP / BCD536HP")], "SDS100")],
};

/** FS2 p.20: 20 fields. */
export const GLOBAL_SETTING: RecordSchema = {
  tag: "GlobalSetting",
  columns: [
    onOff("scanHpdb", "Full Database in Scan", "On"),
    onOff("globalAttenuator", "Global Attenuator", "Off"),
    reserve("reserve1"),
    en("priorityScanMode", "Priority Scan Mode", E.DUAL_WATCH, "Off"),
    en("closeCallMode", "Close Call Mode", E.DUAL_WATCH, "Off"),
    en("wxPriorityMode", "WX Priority Mode", E.WX_PRIORITY, "Off"),
    en("priorityInterval", "Priority Interval", E.PRIORITY_INTERVALS, "2"),
    en("priorityMaxChannels", "Priority Max Channels", E.PRIORITY_MAX_CHANNELS, "100"),
    en("searchKey1", "Search Key 1", E.SEARCH_KEYS, "Custom1"),
    en("searchKey2", "Search Key 2", E.SEARCH_KEYS, "Custom2"),
    en("searchKey3", "Search Key 3", E.SEARCH_KEYS, "Custom3"),
    onOff("keyLock", "Key Lock", "Off"),
    en("keyBeep", "Key Beep", E.KEY_BEEPS, "Auto"),
    int("volume", "Volume", 0, E.VOLUME_MAX.mobile, "8"),
    int("squelch", "Squelch", 0, E.SQUELCH_MAX.mobile, "2"),
    onOff("searchWithScanList", "Search with Scan List", "Off"),
    onOff("searchWithScanSystemAvoid", "Search with Scan System Avoid", "Off"),
    en("siteNacOperation", "Site NAC Operation", E.SITE_NAC_OPERATIONS, "Ignore"),
    en("globalAutoFilter", "Global Auto Filter", E.GLOBAL_FILTERS, "Normal"),
    en("audioOffTime", "Audio Off Time", E.AUDIO_OFF_TIMES, "0"),
  ],
};

/** FS2 p.20-21: 11 fields. */
export const SEARCH_COMMON: RecordSchema = {
  tag: "SearchCommon",
  columns: [
    reserve("reserve1"),
    onOff("repeaterFind", "Repeater Find", "Off"),
    onOff("attenuator", "Attenuator", "Off"),
    en("delay", "Delay (s)", E.DELAYS, "2"),
    en("modulation", "Modulation", E.MODULATIONS, "AUTO"),
    ...digitalCols(),
    en("filter", "Filter", E.FILTERS, "Global"),
  ],
};

/** FS2 p.21. */
export const PRESET_BROADCAST_SCREEN: RecordSchema = {
  tag: "PresetBroadcastScreen",
  columns: [onOff("pager", "Pager", "On"), onOff("fm", "FM", "Off"), onOff("uhfTv", "UHF TV", "Off"), onOff("vhfTv", "VHF TV", "Off"), onOff("noaaWx", "NOAA WX", "Off")],
};

/** FS2 p.21: ten custom bands of enable, lower, upper. */
export const CUSTOM_BROADCAST_SCREEN: RecordSchema = {
  tag: "CustomBroadcastScreen",
  columns: Array.from({ length: 10 }, (_, i) => [onOff(`enable${i}`, `Band ${i}`, "Off"), freq(`lower${i}`, `Band ${i} Lower`), freq(`upper${i}`, `Band ${i} Upper`)]).flat(),
};

/** FS2 p.21. */
export const CURRENT_LOCATION: RecordSchema = { tag: "CurrentLocation", columns: [...latLon(), en("range", "Range (mi)", E.USER_RANGES, "0.0")] };

/** FS2 p.22: Function is SDS150 only (V2.00); real SDS100 files have two fields. */
export const GPS_OPTION: RecordSchema = {
  tag: "GpsOption",
  columns: [en("format", "Location Format", E.GPS_FORMATS, "DMS"), en("baud", "GPS Baud Rate", E.GPS_BAUDS, "4800"), onOff("function", "GPS Function", "Off", { extended: true })],
};

/** FS2 p.22: one row per saved location. */
export const INTERESTING_LOCATION: RecordSchema = { tag: "InterestingLocation", columns: [text("name", "Location Name"), ...latLon(), en("range", "Range (mi)", E.USER_RANGES, "0.0")] };

/** FS2 p.22: Id01-Id37, indexed by service type id. */
export const SERVICE_TYPE: RecordSchema = {
  tag: "ServiceType",
  columns: Array.from({ length: 37 }, (_, i) => {
    const id = i + 1;
    const label = E.SERVICE_TYPES.find((s) => s.value === String(id))?.label ?? `(unused ${id})`;
    return onOff(`st${id}`, label, id <= 4 ? "On" : "Off");
  }),
};

/** FS2 p.22-23: Custom 1-8 (208-215), Racing Officials (216), Racing Teams (217). */
export const CUSTOM_SERVICE_TYPE: RecordSchema = {
  tag: "CustomServiceType",
  columns: [
    ...Array.from({ length: 8 }, (_, i) => onOff(`custom${i + 1}`, `Custom ${i + 1}`, i === 0 ? "On" : "Off")),
    onOff("racingOfficials", "Racing Officials", "Off"),
    onOff("racingTeams", "Racing Teams", "Off"),
  ],
};

/** FS2 p.23. */
export const WEATHER: RecordSchema = {
  tag: "Weather",
  columns: [reserve("reserve1"), en("delay", "Delay (s)", E.DELAYS, "2"), onOff("attenuator", "Attenuator", "Off"), onOff("analogAgc", "Analog AGC", "Off")],
};

/** FS2 p.23: SAME groups 1-5, eight FIPS codes each; `------` is an empty slot. */
export const WX_SAME_LIST: RecordSchema = {
  tag: "WxSameList",
  columns: [idCol("sameId", "SAME Group"), text("name", "Group Name"), ...Array.from({ length: 8 }, (_, i) => raw(`fips${i}`, `FIPS ${i}`, "------"))],
};

/**
 * FS2 p.23: 13 fields. Field 1 is a reserve that real files fill with `8`. The scan display mode is
 * listed among the parameters without a column of its own; real files carry it in field 10.
 */
export const DISPLAY_OPTION: RecordSchema = {
  tag: "DisplayOption",
  columns: [
    reserve("reserve1", "8"),
    reserve("reserve2"),
    reserve("reserve3"),
    reserve("reserve4"),
    reserve("reserve5"),
    en("motTgidFormat", "Motorola TGID Format", E.TGID_FORMATS_MOT, "DEC"),
    reserve("reserve6"),
    reserve("reserve7"),
    onOff("upsideDown", "Upside Down (not used by the SDS100)", "Off"),
    en("scanDisplayMode", "Scan Display Mode", E.SCAN_DISPLAY_MODES, "Mode 1"),
    onOff("simpleMode", "Simple (3 line) Mode", "On"),
    en("edacsTgidFormat", "EDACS TGID Format", E.TGID_FORMATS_EDACS, "AFS"),
    en("colorMode", "Color Mode", E.COLOR_MODES, "COLOR"),
  ],
};

/** FS2 p.24: 18 fields. Reserves 1-5 hold values the specification does not describe; they are kept as read. */
export const BACKLIGHT: RecordSchema = {
  tag: "Backlight",
  columns: [
    reserve("reserve1"),
    reserve("reserve2", "Auto+"),
    reserve("reserve3", "Off"),
    reserve("reserve4", "Off"),
    reserve("reserve5", "30"),
    int("brightness", "Brightness (%)", 10, 100, "40"),
    onOff("keyBacklight", "Key Backlight", "Off"),
    onOff("flashLed", "Flash LED with Backlight Off", "Off"),
    onOff("extPwrLight", "Backlight on External Power", "On"),
    en("sqLight", "Squelch Light", SQ_LIGHTS, "5"),
    en("keyLight", "Key Light", KEY_LIGHTS, "Infinite"),
    en("dimmerMode", "Dimmer Mode", DIMMER_MODES, "Auto"),
    en("autoPolarity", "Auto Polarity", AUTO_POLARITIES, "Auto+"),
    en("manualLevel", "Manual Level", MANUAL_LEVELS, "High"),
    int("dimmerLow", "Dimmer Low (%)", 10, 100, "10"),
    int("dimmerMiddle", "Dimmer Middle (%)", 10, 100, "20"),
    int("dimmerHigh", "Dimmer High (%)", 10, 100, "40"),
    onOff("keyBacklight2", "Key Backlight (SDS200)", "On"),
  ],
};

/** FS2 p.24: favorites-list quick-key states F-Qkey_00 to F-Qkey_99. */
export const QUICK_KEYS_STATUS: RecordSchema = {
  tag: "QuickKeys",
  columns: Array.from({ length: 100 }, (_, i) => onOff(`fqk${String(i).padStart(2, "0")}`, `Favorites QK ${String(i).padStart(2, "0")}`, "On")),
};

/** FS2 p.24: effective on the handheld models only. */
export const BATTERY: RecordSchema = {
  tag: "Battery",
  columns: [
    onOff("batterySave", "Battery Save", "On"),
    reserve("reserve1"),
    reserve("reserve2"),
    int("alertInterval", "Low Battery Alert Interval (s)", 1, 60, "15"),
    en("alertTone", "Low Battery Alert Tone", E.BATTERY_ALERT_TONES, "640"),
    en("alertVolume", "Low Battery Alert Volume", E.KEY_BEEPS, "Auto"),
  ],
};

/** FS2 p.25: four lines of at most 24 characters. */
export const OWNER_INFO: RecordSchema = {
  tag: "OwnerInfo",
  columns: [text("line1", "Line 1", 24, "Uniden"), text("line2", "Line 2", 24, "Bearcat Scanner"), text("line3", "Line 3", 24), text("line4", "Line 4", 24)],
};

/** FS2 p.25. */
export const CLOCK_OPTION: RecordSchema = {
  tag: "ClockOption",
  columns: [reserve("reserve1"), en("timeZone", "Time Zone", E.TIME_ZONES, "-6.0"), onOff("daylightSaving", "Daylight Saving", "On")],
};

/** FS2 p.25: User Rec is documented, but real SDS100 files stop after Replay Duration. */
export const RECORDING_OPTION: RecordSchema = {
  tag: "RecordingOption",
  columns: [en("replayDuration", "Replay Duration", E.REPLAY_DURATIONS, "0"), onOff("userRec", "User Recording", "Off", { extended: true })],
};

/** FS2 p.25-26: custom searches 0-9 (SrchId=1 to 10), 20 fields. */
export const LIMIT_SEARCH: RecordSchema = {
  tag: "LimitSearch",
  columns: [
    idCol("srchId", "Search"),
    text("name", "Name"),
    freq("lower", "Lower", "25000000"),
    freq("upper", "Upper", "27999999"),
    en("modulation", "Modulation", E.MODULATIONS, "AUTO"),
    en("step", "Step", E.SEARCH_STEPS, "Auto"),
    en("delay", "Delay (s)", E.DELAYS, "2"),
    onOff("attenuator", "Attenuator", "Off"),
    onOff("bankStatus", "Bank Enabled", "On"),
    onOff("avoid", "Avoid", "Off"),
    reserve("reserve1"),
    reserve("reserve2"),
    reserve("reserve3"),
    reserve("reserve4"),
    int("holdTime", "Hold Time (s)", 0, 255, "2"),
    ...digitalCols(),
  ],
};

/** FS2 p.26: 18 fields. */
export const CLOSE_CALL: RecordSchema = {
  tag: "CloseCall",
  columns: [
    reserve("reserve1"),
    reserve("reserve2"),
    onOff("avoid", "Avoid (Search with Scan)", "Off"),
    en("pauseTime", "Pause Time", E.CLOSE_CALL_PAUSES, "3"),
    en("alertTone", "Alert Tone", E.ALERT_TONES, "1"),
    en("alertVolume", "Alert Volume", E.ALERT_VOLUMES, "Auto"),
    en("alertColor", "Alert Light", E.ALERT_COLORS, "Yellow"),
    en("alertPattern", "Alert Pattern", E.ALERT_PATTERNS, "Slow Blink"),
    onOff("bandVhfLow1", "VHF Low 1", "On"),
    onOff("bandVhfLow2", "VHF Low 2", "On"),
    onOff("bandAir", "Air", "On"),
    onOff("bandVhfHigh1", "VHF High 1", "On"),
    onOff("bandVhfHigh2", "VHF High 2", "On"),
    onOff("bandUhf", "UHF", "On"),
    onOff("band800", "800 MHz+", "On"),
    reserve("reserve3"),
    reserve("reserve4"),
    int("holdTime", "Hold Time (s)", 0, 255, "2"),
  ],
};

/** FS2 p.26: Tone-Out channels 0-31 (ToneOutId=1 to 32), 14 fields. Tones are in 0.1 Hz. */
export const TONE_OUT: RecordSchema = {
  tag: "ToneOut",
  columns: [
    idCol("toneOutId", "Tone-Out"),
    text("name", "Name"),
    reserve("reserve1"),
    freq("frequency", "Frequency", "137000000"),
    en("modulation", "Modulation", E.TONEOUT_MODULATIONS, "FM"),
    int("toneA", "Tone A (0.1 Hz)", 0, 35000, "0"),
    int("toneB", "Tone B (0.1 Hz)", 0, 35000, "0"),
    onOff("attenuator", "Attenuator", "Off"),
    en("delay", "Delay", E.TONEOUT_DELAYS, "2"),
    onOff("analogAgc", "Analog AGC", "Off"),
    en("alertTone", "Alert Tone", E.ALERT_TONES, "Off"),
    en("alertVolume", "Alert Volume", E.ALERT_VOLUMES, "Auto"),
    en("alertColor", "Alert Light", E.ALERT_COLORS, "Off"),
    en("alertPattern", "Alert Pattern", E.ALERT_PATTERNS, "On"),
  ],
};

/** FS2 p.27: 20 fields (added in V1.07). */
export const WATERFALL: RecordSchema = {
  tag: "Waterfall",
  columns: [
    reserve("reserve1"),
    text("name", "Name"),
    freq("center", "Center Frequency", "97900000"),
    reserve("reserve2"),
    en("modulation", "Modulation", E.MODULATIONS, "AUTO"),
    en("step", "Step", E.WF_STEPS, "Auto"),
    en("span", "Span", E.WF_SPANS, "2.88"),
    reserve("reserve3"),
    reserve("reserve4"),
    reserve("reserve5"),
    reserve("reserve6"),
    reserve("reserve7"),
    en("fftType", "FFT Graph", E.WF_FFT_TYPES, "Line"),
    en("fftDisplay", "FFT Display (%)", E.WF_FFT_DISPLAYS, "50"),
    onOff("maxHold", "Max Hold", "Off"),
    en("maxHoldTime", "Max Hold Time", E.WF_MAX_HOLD_TIMES, "Infinte"),
    en("markerPosition", "Marker Position", E.WF_MARKER_POSITIONS, "Shift"),
    en("rfGain", "RF Gain", E.WF_RF_GAINS, "Auto"),
    en("markerWidth", "Marker Width", E.WF_MARKER_WIDTHS, "Normal"),
    onOff("firstMessage", "First Message", "On"),
  ],
};

/** FS2 p.27: custom waterfall bands (CWFBandId=1 to 10). */
export const CUSTOM_WF_BAND: RecordSchema = {
  tag: "CustomWfBand",
  columns: [
    idCol("cwfBandId", "Waterfall Band"),
    text("name", "Name"),
    freq("center", "Center Frequency", "97900000"),
    reserve("reserve1"),
    en("modulation", "Modulation", E.MODULATIONS, "AUTO"),
    en("step", "Step", E.WF_STEPS, "Auto"),
    en("span", "Span", E.WF_SPANS, "2.88"),
  ],
};

/** FS2 p.27: five signal-level colours and the marker colour, as 6-digit hex. */
export const WF_COLORS: RecordSchema = {
  tag: "WfColors",
  columns: ["level1", "level2", "level3", "level4", "level5", "marker"].map((k, i) => raw(k, k === "marker" ? "Marker" : `Level ${i + 1}`, WF_COLOR_DEFAULTS[i] ?? "")),
};

/** FS2 p.28: sixteen frequencies per line. */
export const AVOID_FREQS: RecordSchema = { tag: "AvoidFreqs", columns: [reserve("reserve1")], variableTail: { kind: "freq", label: "Frequency", perLine: 16 } };
export const IFX_FREQS: RecordSchema = { tag: "IfxFreqs", columns: [reserve("reserve1")], variableTail: { kind: "freq", label: "Frequency", perLine: 16 } };

/** FS2 p.28: modulation and step for each of the 31 bands (BandId=1 to 31). */
export const BAND_DEFAULT: RecordSchema = {
  tag: "BandDefault",
  columns: [idCol("bandId", "Band"), en("modulation", "Modulation", E.BAND_DEFAULT_MODULATIONS, "NFM"), en("step", "Step", E.BAND_DEFAULT_STEPS, "12500")],
};

/** FS2 p.28-29: display items and colours; the tails are kept as read (see display.ts). */
export const DISP_OPT_ITEMS: RecordSchema = {
  tag: "DispOptItems",
  columns: [idCol("dispOptId", "Area"), idCol("dispLayoutId", "Layout")],
  variableTail: { kind: "raw", label: "Item", perLine: 12 },
};
export const DISP_COLORS: RecordSchema = {
  tag: "DispColors",
  columns: [idCol("dispColorId", "Colour Group"), idCol("colorLayoutId", "Layout")],
  variableTail: { kind: "raw", label: "Colour", perLine: 24 },
};

/** The order sections appear in: the order of FS2 p.19-28, which real files follow. */
export const PROFILE_SECTION_ORDER: readonly string[] = [
  "ProductName",
  "GlobalSetting",
  "SearchCommon",
  "PresetBroadcastScreen",
  "CustomBroadcastScreen",
  "CurrentLocation",
  "GpsOption",
  "InterestingLocation",
  "ServiceType",
  "CustomServiceType",
  "Weather",
  "WxSameList",
  "DisplayOption",
  "Backlight",
  "QuickKeys",
  "Battery",
  "OwnerInfo",
  "ClockOption",
  "RecordingOption",
  "LimitSearch",
  "CloseCall",
  "ToneOut",
  "Waterfall",
  "CustomWfBand",
  "WfColors",
  "AvoidFreqs",
  "IfxFreqs",
  "BandDefault",
  "DispOptItems",
  "DispColors",
];

export const PROFILE_SCHEMAS: Readonly<Record<string, RecordSchema>> = {
  ProductName: PRODUCT_NAME,
  GlobalSetting: GLOBAL_SETTING,
  SearchCommon: SEARCH_COMMON,
  PresetBroadcastScreen: PRESET_BROADCAST_SCREEN,
  CustomBroadcastScreen: CUSTOM_BROADCAST_SCREEN,
  CurrentLocation: CURRENT_LOCATION,
  GpsOption: GPS_OPTION,
  InterestingLocation: INTERESTING_LOCATION,
  ServiceType: SERVICE_TYPE,
  CustomServiceType: CUSTOM_SERVICE_TYPE,
  Weather: WEATHER,
  WxSameList: WX_SAME_LIST,
  DisplayOption: DISPLAY_OPTION,
  Backlight: BACKLIGHT,
  QuickKeys: QUICK_KEYS_STATUS,
  Battery: BATTERY,
  OwnerInfo: OWNER_INFO,
  ClockOption: CLOCK_OPTION,
  RecordingOption: RECORDING_OPTION,
  LimitSearch: LIMIT_SEARCH,
  CloseCall: CLOSE_CALL,
  ToneOut: TONE_OUT,
  Waterfall: WATERFALL,
  CustomWfBand: CUSTOM_WF_BAND,
  WfColors: WF_COLORS,
  AvoidFreqs: AVOID_FREQS,
  IfxFreqs: IFX_FREQS,
  BandDefault: BAND_DEFAULT,
  DispOptItems: DISP_OPT_ITEMS,
  DispColors: DISP_COLORS,
};

/** Sections that appear once. */
export const SINGLE_ROW_SECTIONS: ReadonlySet<string> = new Set([
  "ProductName",
  "GlobalSetting",
  "SearchCommon",
  "PresetBroadcastScreen",
  "CustomBroadcastScreen",
  "CurrentLocation",
  "GpsOption",
  "ServiceType",
  "CustomServiceType",
  "Weather",
  "DisplayOption",
  "Backlight",
  "QuickKeys",
  "Battery",
  "OwnerInfo",
  "ClockOption",
  "RecordingOption",
  "CloseCall",
  "Waterfall",
  "WfColors",
]);

/**
 * The models a section or field applies to, where FS2 says so. A key absent here applies to all.
 * FS2 covers the SDS100, SDS150 and SDS200; it says nothing about the BCDx36HP.
 */
export const PROFILE_APPLICABILITY: Readonly<Record<string, readonly E.TargetFamily[]>> = {
  "GlobalSetting.globalAutoFilter": ["SDS100", "SDS200"], // FS2 p.20
  "SearchCommon.filter": ["SDS100", "SDS200"], // FS2 p.21
  "GpsOption.function": ["SDS150"], // FS2 p.22
  "Backlight.brightness": ["SDS100"], // FS2 p.24
  "Backlight.keyBacklight": ["SDS100"],
  "Backlight.extPwrLight": ["SDS100"],
  "Backlight.dimmerMode": ["SDS200"],
  "Backlight.autoPolarity": ["SDS200"],
  "Backlight.manualLevel": ["SDS200"],
  "Backlight.dimmerLow": ["SDS200"],
  "Backlight.dimmerMiddle": ["SDS200"],
  "Backlight.dimmerHigh": ["SDS200"],
  "Backlight.keyBacklight2": ["SDS200"],
  Battery: ["SDS100", "SDS150"], // FS2 p.24: handheld models only
};

/** Whether FS2 says a section (`Battery`) or field (`Backlight.brightness`) applies to a family. */
export function appliesToFamily(sectionOrField: string, family: E.TargetFamily): boolean {
  const section = sectionOrField.split(".")[0] ?? sectionOrField;
  const sec = PROFILE_APPLICABILITY[section];
  if (sec && !sec.includes(family)) return false;
  const fld = PROFILE_APPLICABILITY[sectionOrField];
  return !fld || fld.includes(family);
}

/** FS2 p.20: the volume and squelch maximum for a family (the SDS200 is the mobile model). */
export function volumeMax(family: E.TargetFamily): number {
  return E.isMobileFamily(family) ? E.VOLUME_MAX.mobile : E.VOLUME_MAX.handheld;
}
export function squelchMax(family: E.TargetFamily): number {
  return E.isMobileFamily(family) ? E.SQUELCH_MAX.mobile : E.SQUELCH_MAX.handheld;
}
