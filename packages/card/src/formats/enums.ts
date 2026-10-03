/**
 * The value lists the card files use. Each list cites the File Specification V2.00 page it comes
 * from (FS2 p.N). Labels are this package's wording for a user interface.
 */
import type { Choice } from "./columns.js";

const c = (value: string, label = value): Choice => ({ value, label });
const range = (from: number, to: number, suffix = ""): Choice[] => {
  const out: Choice[] = [];
  for (let i = from; i <= to; i++) out.push(c(String(i), `${i}${suffix}`));
  return out;
};

/** FS2 p.8: On/Off fields are the literal strings `On` and `Off`. */
export const ON_OFF: readonly Choice[] = [c("Off"), c("On")];
export const AVOID: readonly Choice[] = [c("Off", "-"), c("On", "Avoid")];
export const YES_NO: readonly Choice[] = [c("Off", "No"), c("On", "Yes")];

export type SystemType =
  | "Conventional"
  | "Motorola"
  | "Edacs"
  | "Ltr"
  | "P25Standard"
  | "P25OneFrequency"
  | "P25X2_TDMA"
  | "MotoTrbo"
  | "DmrOneFrequency"
  | "Nxdn"
  | "NxdnOneFrequency";

/** FS2 p.11-12, Trunk field 6. `Scat` is listed as reserved and left out. */
export const SYSTEM_TYPES: readonly Choice[] = [
  c("Conventional"),
  c("Motorola"),
  c("Edacs", "EDACS"),
  c("Ltr", "LTR"),
  c("P25Standard", "P25 Trunk"),
  c("P25OneFrequency", "P25 One Frequency"),
  c("P25X2_TDMA", "P25 X2-TDMA"),
  c("MotoTrbo", "MotoTRBO Trunk"),
  c("DmrOneFrequency", "DMR One Frequency"),
  c("Nxdn", "NXDN Trunk"),
  c("NxdnOneFrequency", "NXDN One Frequency"),
];

export const TRUNK_SYSTEM_TYPES: readonly Choice[] = SYSTEM_TYPES.filter((s) => s.value !== "Conventional");

export const isTrunkType = (t: string): boolean => t !== "Conventional";
export const isP25Type = (t: string): boolean => t === "P25Standard" || t === "P25X2_TDMA" || t === "P25OneFrequency";
export const isOneFrequencyType = (t: string): boolean => t === "P25OneFrequency" || t === "DmrOneFrequency" || t === "NxdnOneFrequency";

/**
 * Service types (FuncTagId): 1-37 with gaps, and the custom ids 208-217 (FS2 p.53). FS2 p.16 allows
 * 218 in a record, but no service type 218 is defined.
 */
export const SERVICE_TYPES: readonly Choice[] = [
  c("1", "Multi-Dispatch"),
  c("2", "Law Dispatch"),
  c("3", "Fire Dispatch"),
  c("4", "EMS Dispatch"),
  c("6", "Multi-Tac"),
  c("7", "Law Tac"),
  c("8", "Fire-Tac"),
  c("9", "EMS-Tac"),
  c("11", "Interop"),
  c("12", "Hospital"),
  c("13", "Ham"),
  c("14", "Public Works"),
  c("15", "Aircraft"),
  c("16", "Federal"),
  c("17", "Business"),
  c("20", "Railroad"),
  c("21", "Other"),
  c("22", "Multi-Talk"),
  c("23", "Law Talk"),
  c("24", "Fire-Talk"),
  c("25", "EMS-Talk"),
  c("26", "Transportation"),
  c("29", "Emergency Ops"),
  c("30", "Military"),
  c("31", "Media"),
  c("32", "Schools"),
  c("33", "Security"),
  c("34", "Utilities"),
  c("37", "Corrections"),
  c("208", "Custom 1"),
  c("209", "Custom 2"),
  c("210", "Custom 3"),
  c("211", "Custom 4"),
  c("212", "Custom 5"),
  c("213", "Custom 6"),
  c("214", "Custom 7"),
  c("215", "Custom 8"),
  c("216", "Racing Officials"),
  c("217", "Racing Teams"),
];
/** The service type this package gives a new channel when none is known: Custom 1. */
export const DEFAULT_USER_SERVICE_TYPE = "208";
export const serviceTypeLabel = (id: string | number): string => SERVICE_TYPES.find((s) => s.value === String(id))?.label ?? `Service ${id}`;

/** FS2 p.16: channel modulation. Search, limit search and discovery add WFM and FMB (FS2 p.21, p.25, p.44). */
export const CHANNEL_MODULATIONS: readonly Choice[] = [c("AUTO", "Auto"), c("AM"), c("NFM"), c("FM")];
export const MODULATIONS: readonly Choice[] = [...CHANNEL_MODULATIONS, c("WFM"), c("FMB")];
/** FS2 p.13: site modulation. */
export const SITE_MODULATIONS: readonly Choice[] = [c("AUTO", "Auto"), c("NFM"), c("FM")];
/** FS2 p.26: Tone-Out modulation. */
export const TONEOUT_MODULATIONS: readonly Choice[] = [c("AUTO", "Auto"), c("NFM"), c("FM")];
/** FS2 p.28: band default modulation. */
export const BAND_DEFAULT_MODULATIONS: readonly Choice[] = [c("AM"), c("NFM"), c("FM"), c("WFM"), c("FMB")];

/** FS2 p.17: TGID audio type. */
export const AUDIO_TYPES: readonly Choice[] = [c("ALL", "All"), c("ANALOG", "Analog"), c("DIGITAL", "Digital")];
/** FS2 p.17: TDMA slot. */
export const TDMA_SLOTS: readonly Choice[] = [c("Any"), c("1"), c("2")];

/** FS2 p.8: alert tone type. */
export const ALERT_TONES: readonly Choice[] = [c("Off"), ...range(1, 9).map((x) => c(x.value, `Tone ${x.value}`))];
/** FS2 p.12: the Trunk record's emergency alert tone also allows 0. */
export const EMERGENCY_ALERT_TONES: readonly Choice[] = [c("Off"), ...range(0, 9).map((x) => c(x.value, `Tone ${x.value}`))];
/** FS2 p.8: alert volume. */
export const ALERT_VOLUMES: readonly Choice[] = [c("Auto"), ...range(1, 15)];
/** FS2 p.8: alert light colour. */
export const ALERT_COLORS: readonly Choice[] = [c("Off"), c("Blue"), c("Red"), c("Magenta"), c("Green"), c("Cyan"), c("Yellow"), c("White")];
/** FS2 p.8: alert light pattern. */
export const ALERT_PATTERNS: readonly Choice[] = [c("On"), c("Slow Blink"), c("Fast Blink")];

/** FS2 p.8: scan and search delay in seconds; negative values force a resume. */
export const DELAYS: readonly Choice[] = ["30", "10", "5", "4", "3", "2", "1", "0", "-5", "-10"].map((v) => c(v, `${v} s`));
/** FS2 p.16: volume offset. */
export const VOLUME_OFFSETS: readonly Choice[] = ["-3", "-2", "-1", "0", "1", "2", "3"].map((v) => c(v, Number(v) > 0 ? `+${v}` : v));

/** FS2 p.11: quick key `Off` or 0-99. Real files also write `None` for an unset key. */
export const QUICK_KEYS: readonly Choice[] = [c("Off", "None"), ...range(0, 99)];
/** FS2 p.11: system number tag `Off` or 0-99. */
export const NUMBER_TAGS_99: readonly Choice[] = [c("Off", "None"), ...range(0, 99)];
/** FS2 p.16: channel number tag `Off` or 0-999. */
export const NUMBER_TAGS_999: readonly Choice[] = [c("Off", "None"), ...range(0, 999)];

/** FS2 p.8: digital waiting time is 0-1000 ms; this is an integer column, not a list. */
export const DIGITAL_WAITING_TIME = { min: 0, max: 1000 } as const;
/** FS2 p.8: digital threshold mode. */
export const P25_THRESHOLD_MODES: readonly Choice[] = [c("Auto"), c("Manual"), c("Default")];
/** FS2 p.8: digital threshold level. */
export const P25_THRESHOLD_LEVELS: readonly Choice[] = range(5, 13);

/** FS2 p.12: Motorola status bits. */
export const STATUS_BITS: readonly Choice[] = [c("Ignore"), c("Yes")];
/** FS2 p.12: end code. */
export const END_CODES: readonly Choice[] = [c("Analog"), c("Analog+Digital"), c("Ignore")];
/** FS2 p.12: NXDN TGID format. */
export const NXDN_TGID_TYPES: readonly Choice[] = [c("NEXEDGE"), c("IDAS")];
/** FS2 p.13: Motorola band type. `Sprinter` is the specification's own spelling of "Splinter"; keep it. */
export const MOT_BAND_TYPES: readonly Choice[] = [c("Standard"), c("Sprinter", "Splinter"), c("Custom")];
/** FS2 p.13: EDACS band type. */
export const EDACS_BAND_TYPES: readonly Choice[] = [c("Wide"), c("Narrow")];
/** FS2 p.13: location type; `Rectangles` means `Rectangle` records follow. */
export const LOC_TYPES: readonly Choice[] = [c("Circle"), c("Rectangles")];
/** FS2 p.14, p.16, p.21: filter (SDS100/SDS200). */
export const FILTERS: readonly Choice[] = [c("Global"), c("Normal"), c("Invert"), c("Auto"), c("Wide Normal"), c("Wide Invert"), c("Wide Auto"), c("Off")];
/** FS2 p.20: the global auto filter has no `Global` value. */
export const GLOBAL_FILTERS: readonly Choice[] = FILTERS.filter((f) => f.value !== "Global");
/** FS2 p.13-14: P25 control channel type (SDS150 only, V2.00). */
export const CCH_TYPES: readonly Choice[] = [c("FDMA"), c("TDMA")];

/** FS2 p.12-13: fleet map size codes `0`, `1`-`9`, `A`-`E` per block. */
export const FLEET_MAP_CODES: readonly Choice[] = [
  ...range(0, 9).map((x) => c(x.value, `S-${x.value}`)),
  c("A", "S-10"),
  c("B", "S-11"),
  c("C", "S-12"),
  c("D", "S-13"),
  c("E", "S-14"),
];

/** FS2 p.20: search key functions. */
export const SEARCH_KEYS: readonly Choice[] = [
  c("Off", "None"),
  ...range(0, 9).map((x) => c(`Custom${x.value}`, `Custom ${x.value}`)),
  c("ToneOut", "Tone Out"),
  c("CloseCall", "Close Call"),
  c("Waterfall"),
];
/** FS2 p.8, p.25: search step in Hz. */
export const SEARCH_STEPS: readonly Choice[] = [
  c("Auto"),
  ...["5000", "6250", "7500", "8333", "10000", "12500", "15000", "20000", "25000", "50000", "100000"].map((v) => c(v, `${(Number(v) / 1000).toFixed(3)} kHz`)),
];
/** FS2 p.28: band default steps (no Auto). */
export const BAND_DEFAULT_STEPS: readonly Choice[] = SEARCH_STEPS.filter((s) => s.value !== "Auto");
/** FS2 p.27: waterfall steps (no 7.5 or 15 kHz). */
export const WF_STEPS: readonly Choice[] = SEARCH_STEPS.filter((s) => s.value !== "7500" && s.value !== "15000");

/** FS2 p.20: priority scan and close call modes. */
export const DUAL_WATCH: readonly Choice[] = [c("Off"), c("DND", "Do Not Disturb"), c("Priority")];
/** FS2 p.20: weather priority. */
export const WX_PRIORITY: readonly Choice[] = [c("Off"), c("Priority")];
/** FS2 p.20: priority interval, 1-10 s. */
export const PRIORITY_INTERVALS: readonly Choice[] = range(1, 10, " s");
/** FS2 p.20: priority max channels, 1-100. */
export const PRIORITY_MAX_CHANNELS: readonly Choice[] = range(1, 100);
/** FS2 p.20, p.24: key beep and battery alert volume. */
export const KEY_BEEPS: readonly Choice[] = [c("Off"), ...range(1, 15), c("Auto")];
/** FS2 p.20: volume is 0-15 on a handheld and 0-29 on a mobile (SDS200). */
export const VOLUME_MAX = { handheld: 15, mobile: 29 } as const;
/** FS2 p.20: squelch is 0-15 on a handheld and 0-19 on a mobile (SDS200). */
export const SQUELCH_MAX = { handheld: 15, mobile: 19 } as const;
/** FS2 p.20: site NAC operation. */
export const SITE_NAC_OPERATIONS: readonly Choice[] = [c("Ignore", "Ignore Site NAC"), c("Compare", "Use Site NAC")];
/** FS2 p.20: audio off time in ms; 0 is infinite. */
export const AUDIO_OFF_TIMES: readonly Choice[] = [
  c("0", "Infinite"),
  c("100", "100 ms"),
  c("500", "500 ms"),
  ...["1", "2", "3", "4", "5", "10", "30"].map((s) => c(String(Number(s) * 1000), `${s} s`)),
];
/** FS2 p.22: location format. */
export const GPS_FORMATS: readonly Choice[] = [c("DMS"), c("Decimal")];
/** FS2 p.22: GPS baud rate. */
export const GPS_BAUDS: readonly Choice[] = [c("Off"), c("4800"), c("9600"), c("19200"), c("38400"), c("57600"), c("115200")];
/** FS2 p.21-22: range in miles, 0-50 in 0.5 steps. */
export const USER_RANGES: readonly Choice[] = Array.from({ length: 101 }, (_, i) => c((i / 2).toFixed(1)));
/** FS2 p.25: time zone, -14.0 to 14.0 in 0.5 steps. */
export const TIME_ZONES: readonly Choice[] = Array.from({ length: 57 }, (_, i) => {
  const v = 14 - i / 2;
  const s = v.toFixed(1);
  return c(s, v > 0 ? `GMT +${s}` : v === 0 ? "GMT" : `GMT ${s}`);
});
/** FS2 p.25: replay duration, 0 (off) or 30-240 s in 30 s steps. */
export const REPLAY_DURATIONS: readonly Choice[] = [c("0", "Off"), ...[30, 60, 90, 120, 150, 180, 210, 240].map((n) => c(String(n), `${n} s`))];
/** FS2 p.26: close call pause time. */
export const CLOSE_CALL_PAUSES: readonly Choice[] = [...["3", "5", "10", "15", "30", "45", "60"].map((v) => c(v, `${v} s`)), c("Infinite")];
/** FS2 p.26: Tone-Out delay (no negative values). */
export const TONEOUT_DELAYS: readonly Choice[] = [...["0", "1", "2", "3", "4", "5", "10", "30"].map((v) => c(v, `${v} s`)), c("Infinite")];
/** FS2 p.44: discovery delay, 0-5 s. */
export const DISCOVERY_DELAYS: readonly Choice[] = range(0, 5, " s");
/** FS2 p.44: discovery record duration in seconds. */
export const DISCOVERY_DURATIONS: readonly Choice[] = [c("0", "None"), ...[30, 60, 90, 120, 150, 180, 300, 600].map((n) => c(String(n), `${n} s`))];
/** FS2 p.44: discovery time-out timer; `0` is off. */
export const DISCOVERY_TIMEOUTS: readonly Choice[] = [c("0", "Off"), c("10", "10 s"), c("30", "30 s"), c("60", "60 s")];
/** FS2 p.44: discovery logging. */
export const DISCOVERY_LOGGING: readonly Choice[] = [c("All"), c("New", "New Only")];
/** FS2 p.23: scan display mode, held in a reserve column of DisplayOption. */
export const SCAN_DISPLAY_MODES: readonly Choice[] = [c("Mode 1"), c("Mode 2")];
/** FS2 p.23: Motorola TGID display format. */
export const TGID_FORMATS_MOT: readonly Choice[] = [c("DEC", "Decimal"), c("HEX", "Hexadecimal")];
/** FS2 p.23: EDACS TGID display format. */
export const TGID_FORMATS_EDACS: readonly Choice[] = [c("AFS", "AFS"), c("DEC", "Decimal")];
/** FS2 p.23: display colour mode. */
export const COLOR_MODES: readonly Choice[] = [c("COLOR", "Color"), c("BLACK", "Black"), c("WHITE", "White")];
/** FS2 p.24: battery alert tone in Hz. */
export const BATTERY_ALERT_TONES: readonly Choice[] = ["640", "780", "920", "1060", "1200"].map((v) => c(v, `${v} Hz`));
/** FS2 p.27: waterfall span in MHz. */
export const WF_SPANS: readonly Choice[] = ["0.36", "0.72", "1.44", "2.88", "5.76", "8.64", "17.28"].map((v) => c(v, `${v} MHz`));
/** FS2 p.27: waterfall FFT share of the screen, in percent. */
export const WF_FFT_DISPLAYS: readonly Choice[] = ["25", "50", "75", "100"].map((v) => c(v, `${v} %`));
/** FS2 p.27: waterfall FFT graph. */
export const WF_FFT_TYPES: readonly Choice[] = [c("Line"), c("Bar")];
/**
 * FS2 p.27: max hold time `3`, `10`, `Infinite`. Real files spell the last one `Infinte`, so both
 * are accepted and `Infinte` is the default this package writes.
 */
export const WF_MAX_HOLD_TIMES: readonly Choice[] = [c("3", "3 s"), c("10", "10 s"), c("Infinte", "Infinite"), c("Infinite")];
/** FS2 p.27: marker position. */
export const WF_MARKER_POSITIONS: readonly Choice[] = [c("Shift", "Adjustable"), c("Fixed", "Fixed in centre")];
/** FS2 p.27: marker width. */
export const WF_MARKER_WIDTHS: readonly Choice[] = [c("Narrow"), c("Normal"), c("Wide")];
/** FS2 p.27: RF gain. */
export const WF_RF_GAINS: readonly Choice[] = [c("Auto"), ...range(0, 15)];

/** The model families a card can belong to. */
export type TargetFamily = "BCDx36HP" | "SDS100" | "SDS150" | "SDS200";
export type ScannerModel = "BCD436HP" | "BCD536HP" | "SDS100" | "SDS150" | "SDS200";
export const SCANNER_MODELS: readonly Choice[] = [c("BCD436HP"), c("BCD536HP"), c("SDS100"), c("SDS150"), c("SDS200")];

/** The family of a model name such as `SDS100`, `USDS200`, `BCD436HP`. */
export function familyOfModel(model: string): TargetFamily {
  const m = model.toUpperCase().replace(/^U/, "").replace(/E$/, "");
  if (m.startsWith("SDS200")) return "SDS200";
  if (m.startsWith("SDS150")) return "SDS150";
  if (m.startsWith("SDS100")) return "SDS100";
  return "BCDx36HP";
}

/**
 * The value profile.cfg's `ProductName` carries for a family. FS2 p.20 gives `SDS100`.
 */
// UNVERIFIED: re-derive from FS2 p.20
// FS2 names only the SDS100 value. `SDS150` and `SDS200` follow the same pattern; `BCDx36` for the
// BCD436HP/BCD536HP is not in any specification this package was checked against.
export function productNameOf(f: TargetFamily): string {
  return f === "BCDx36HP" ? "BCDx36" : f;
}

/** FS2 p.20 calls the SDS200 the mobile model (larger volume and squelch ranges). */
export const isMobileFamily = (f: TargetFamily): boolean => f === "SDS200";
