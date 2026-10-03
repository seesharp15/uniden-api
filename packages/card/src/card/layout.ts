/**
 * Where things are on the card and how files are named (FS2 p.3-5). Paths in this package are
 * relative to the `BCDx36HP` folder at the card root and use `/`.
 */

/** FS2 p.3: the folder at the card root; the SDS models keep the BCDx36HP name. */
export const CARD_ROOT_DIR = "BCDx36HP";

export const SCANNER_INF = "scanner.inf";
export const PROFILE_CFG = "profile.cfg";
/** FS2 p.3: spelled `discvery.cfg`. */
export const DISCOVERY_CFG = "discvery.cfg";
export const APP_DATA_CFG = "app_data.cfg";
export const FAVORITES_DIR = "favorites_lists";
export const F_LIST_CFG = `${FAVORITES_DIR}/f_list.cfg`;
export const HPDB_DIR = "HPDB";
export const HPDB_CFG = `${HPDB_DIR}/hpdb.cfg`;
export const FIRMWARE_DIR = "firmware";
export const AUDIO_DIR = "audio";
export const INNER_REC_DIR = `${AUDIO_DIR}/inner_rec`;
export const USER_REC_DIR = `${AUDIO_DIR}/user_rec`;
export const ALERT_DIR = `${AUDIO_DIR}/alert`;
export const DISCOVERY_DIR = "discovery";
export const ACTIVITY_LOG_DIR = "activity_log";

/** FS2 p.3-4: the folders of a card. */
export const SCANNER_DIRS: readonly string[] = [
  FAVORITES_DIR,
  HPDB_DIR,
  FIRMWARE_DIR,
  AUDIO_DIR,
  INNER_REC_DIR,
  USER_REC_DIR,
  ALERT_DIR,
  DISCOVERY_DIR,
  `${DISCOVERY_DIR}/Conventional`,
  `${DISCOVERY_DIR}/Trunk`,
  ACTIVITY_LOG_DIR,
];

/** FS2 p.3: favorites lists are numbered f_000001 to f_999999. */
export const MAX_FAVORITES_FILE_NUMBER = 999999;

const six = (n: number): string => String(n).padStart(6, "0");

/** `f_004321.hpd` for 4321 (FS2 p.3). */
export function favoritesFileName(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > MAX_FAVORITES_FILE_NUMBER) throw new RangeError(`favorites file number ${n} is outside 1-${MAX_FAVORITES_FILE_NUMBER}`);
  return `f_${six(n)}.hpd`;
}

/** The number of a favorites file name, or null when the name is not one. Case is ignored (FAT). */
export function favoritesFileNumber(name: string): number | null {
  const m = /^f_(\d{6})\.hpd$/i.exec(name);
  if (!m) return null;
  const n = Number(m[1]);
  return n >= 1 ? n : null;
}

/** The lowest favorites file number not in use (FS2 p.3); null when all are taken. */
export function lowestFreeFavoritesNumber(usedNames: Iterable<string>): number | null {
  const taken = new Set<number>();
  for (const name of usedNames) {
    const n = favoritesFileNumber(name);
    if (n !== null) taken.add(n);
  }
  for (let n = 1; n <= MAX_FAVORITES_FILE_NUMBER; n++) if (!taken.has(n)) return n;
  return null;
}

/** A state's database file, `s_000009.hpd`; StateId 0 is the multi-state file (FS2 p.3). */
export const stateFileName = (stateId: number): string => `s_${six(stateId)}.hpd`;
/** A state's avoid file, `s_000009.avd` (FS2 p.3, p.45). */
export const avoidFileName = (stateId: number): string => `s_${six(stateId)}.avd`;

/** The StateId of an `s_nnnnnn.hpd` or `.avd` name, or null. */
export function stateIdOfFile(name: string): number | null {
  const m = /^s_(\d{6})\.(hpd|avd)$/i.exec(name);
  return m ? Number(m[1]) : null;
}

/**
 * Decodes a `user_rec` session folder name: eight hex digits holding a 32-bit FAT date and time
 * (FS2 p.5). Bits 31-25 year since 1980, 24-21 month, 20-16 day, 15-11 hour, 10-5 minute, 4-0
 * seconds / 2. The specification's printed example has lost a digit and its sample code parses in
 * base 10; this follows the bit layout. Null when the name is not eight hex digits.
 */
export function decodeHexTimestamp(name: string): { year: number; month: number; day: number; hour: number; minute: number; second: number } | null {
  if (!/^[0-9A-Fa-f]{8}$/.test(name)) return null;
  const v = parseInt(name, 16);
  return {
    year: 1980 + ((v >>> 25) & 0x7f),
    month: (v >>> 21) & 0x0f,
    day: (v >>> 16) & 0x1f,
    hour: (v >>> 11) & 0x1f,
    minute: (v >>> 5) & 0x3f,
    second: (v & 0x1f) * 2,
  };
}

/** The inverse of {@link decodeHexTimestamp}: upper-case hex, eight digits. */
export function encodeHexTimestamp(t: { year: number; month: number; day: number; hour: number; minute: number; second: number }): string {
  const v = (((t.year - 1980) & 0x7f) << 25) | ((t.month & 0x0f) << 21) | ((t.day & 0x1f) << 16) | ((t.hour & 0x1f) << 11) | ((t.minute & 0x3f) << 5) | ((t.second >> 1) & 0x1f);
  return (v >>> 0).toString(16).toUpperCase().padStart(8, "0");
}

/** A recording file name, `YYYY-MM-DD_hh-mm-ss.wav` (FS2 p.3). */
export function recordingFileName(d: Date): string {
  const p = (n: number): string => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}.wav`;
}

export type FirmwareKind = "main" | "sub" | "ble" | "wifi" | "zip" | "city" | "hpdb" | "other";

/**
 * Classifies a file of the `firmware` folder by its name. FS2 p.3 documents
 * `<MODEL>_Vx_xx_xx.scn`, `ZipTable_Vx_xx_xx.dat` and `CityTable_Vx_xx_xx.dat`.
 */
// UNVERIFIED: re-derive from FS2 p.3
// FS2 lists only the BCDx36HP `.scn` names and the two tables. The SDS names this also reads
// (`SDS-100_V…bin`, `-SUB_V…firm`, `-BLE`, `BC-WF1_V…bin`, `MasterHPDB_…`) are not in the
// specification.
export function classifyFirmwareFile(name: string): { kind: FirmwareKind; model?: string; version?: string } {
  const dot = name.lastIndexOf(".");
  const base = dot < 0 ? name : name.slice(0, dot);
  const ext = dot < 0 ? "" : name.slice(dot).toUpperCase();
  const ver = /_V(\d+)_(\d+)_(\d+)$/i.exec(base);
  const version = ver ? `${Number(ver[1])}.${(ver[2] ?? "").padStart(2, "0")}.${(ver[3] ?? "").padStart(2, "0")}` : undefined;
  const withVersion = <T extends object>(o: T): T & { version?: string } => (version === undefined ? o : { ...o, version });
  const up = base.toUpperCase();
  if (up.startsWith("BC-WF1_") && ext === ".BIN") return withVersion({ kind: "wifi" as const });
  if (up.startsWith("ZIPTABLE_")) return withVersion({ kind: "zip" as const });
  if (up.startsWith("CITYTABLE_")) return withVersion({ kind: "city" as const });
  if (up.startsWith("MASTERHPDB_")) return { kind: "hpdb" };
  const m = /^([A-Z0-9-]+?)(-SUB|-BLE)?_V/i.exec(base);
  if (m && (ext === ".BIN" || ext === ".FIRM" || ext === ".SCN")) {
    const part = m[2]?.toUpperCase();
    const kind: FirmwareKind = part === "-SUB" ? "sub" : part === "-BLE" ? "ble" : "main";
    return withVersion({ kind, model: (m[1] ?? "").replace("SDS-", "SDS") });
  }
  return { kind: "other" };
}
