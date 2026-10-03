/**
 * Frequencies are integers in Hz everywhere in the files: 851.0125 MHz is `851012500` (FS2 p.6).
 */

/**
 * The 31 bands of BandDefault (FS2 p.28: BandId=1 to 31), inclusive, in Hz. FS2 does not list the
 * band edges; these are the band table of Uniden's SDS100 manual, with each band running up to the next one
 * where the coverage is continuous. A frequency in a gap (512-758, 824-849, 869-894, 960-1240 MHz)
 * is outside the scanner's coverage.
 */
export const FREQUENCY_BANDS: readonly (readonly [number, number])[] = [
  [25000000, 26964999],
  [26965000, 27409999],
  [27410000, 27999999],
  [28000000, 29699999],
  [29700000, 49999999],
  [50000000, 53999999],
  [54000000, 71999999],
  [72000000, 75999999],
  [76000000, 87999999],
  [88000000, 107999999],
  [108000000, 136999999],
  [137000000, 143999999],
  [144000000, 147999999],
  [148000000, 150799999],
  [150800000, 161999999],
  [162000000, 173999999],
  [174000000, 215999999],
  [216000000, 224999999],
  [225000000, 379999999],
  [380000000, 399999999],
  [400000000, 405999999],
  [406000000, 419999999],
  [420000000, 449999999],
  [450000000, 469999999],
  [470000000, 512000000],
  [758000000, 787999999],
  [788000000, 805999999],
  [806000000, 823987500],
  [849012500, 868987500],
  [894012500, 960000000],
  [1240000000, 1300000000],
];

/** The index (0-30) of the band holding a frequency, or -1; BandId is the index plus one. */
export function bandIndexOf(hz: number): number {
  return FREQUENCY_BANDS.findIndex(([lo, hi]) => lo <= hz && hz <= hi);
}

/** Whether a frequency is a whole number of Hz inside the scanner's coverage. `acceptZero` allows the unset value 0. */
export function isValidFrequency(hz: number, acceptZero = false): boolean {
  if (acceptZero && hz === 0) return true;
  return Number.isInteger(hz) && bandIndexOf(hz) >= 0;
}

/** MHz with six decimals: 851012500 gives "851.012500". */
export function hzToMhzText(hz: number): string {
  const whole = Math.floor(hz / 1_000_000);
  const frac = hz % 1_000_000;
  return `${whole}.${String(frac).padStart(6, "0")}`;
}

/** Short MHz for display, at least three decimals: 851012500 gives "851.0125", 154000000 gives "154.000". */
export function hzToMhzShort(hz: number): string {
  const t = hzToMhzText(hz).replace(/0+$/, "");
  const [w = "", f = ""] = t.split(".");
  return `${w}.${f.padEnd(3, "0")}`;
}

/** Parses "154.0125" (MHz) to Hz; also takes a plain 8-10 digit integer as Hz. Null when it is not a frequency. */
export function parseMhz(text: string): number | null {
  const t = text.trim();
  if (t === "") return null;
  if (/^\d{8,10}$/.test(t)) return Number(t);
  const n = Number(t);
  if (!Number.isFinite(n) || n < 0 || n >= 4000) return null;
  return Math.round(n * 1_000_000);
}

/** A frequency field to Hz. An empty or unreadable field reads as 0. */
export function parseHzField(field: string): number {
  if (field === "") return 0;
  const n = Number(field);
  return Number.isInteger(n) && n >= 0 ? n : 0;
}
