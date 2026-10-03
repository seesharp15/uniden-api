/**
 * `app_data.cfg`: the state the scanner resumes at power-on (FS2 p.3, p.46-49). The scanner writes
 * it; a PC application must delete it whenever it writes program data to the card (FS2 p.3), which
 * the card writer here does. This module reads it, for a viewer or an emulator.
 *
 * Scan-position rows wrap an ordinary `.hpd` record: the row tag, a hold flag for systems,
 * departments and sites, then the wrapped record's own tag and fields
 * (`ScanTrunkSystem  On  Trunk  TrunkId=12  ...`).
 */
import { splitHeader } from "../card/header.js";
import { parseTabDocument, type TabRecord } from "./tab.js";

/** FS2 p.46: the 24 modes of `ModeInfo`. */
export const APP_DATA_MODES: readonly string[] = [
  "Scan",
  "ScanHold",
  "ToneOut",
  "ToneOutHold",
  "CustomSearch",
  "CustomSearchHold",
  "QuickSearch",
  "QuickSearchHold",
  "IDsearch",
  "IDsearchhold",
  "IDscan",
  "IDmanual",
  "EdacsIDSearch",
  "EdacsIDSearchHold",
  "EdacsIDScan",
  "EdacsIDManual",
  "LTRIDSearch",
  "LTRIDSearchHold",
  "LTRIDScan",
  "LTRIDManual",
  "CloseCallOnly",
  "WeatherScan",
  "WeatherHold",
  "Waterfall",
];

/** FS2 p.46: `ScanListType` types. */
export const SCAN_LIST_TYPES: readonly string[] = ["FullDatabase", "FavoritesList", "SearchWithScan"];

/** FS2 p.46-48: scan-position rows with a hold flag before the wrapped record. */
const HELD_ROWS: Readonly<Record<string, string>> = {
  ScanConvSystem: "Conventional",
  ScanTrunkSystem: "Trunk",
  "ScanC-Group": "C-Group",
  "ScanT-Group": "T-Group",
  ScanSite: "Site",
};
/** FS2 p.47-49: scan-position rows without a hold flag. */
const PLAIN_ROWS: Readonly<Record<string, string>> = {
  "ScanC-Freq": "C-Freq",
  ScanTGID: "TGID",
  "ScanT-Freq": "T-Freq",
};

export interface ScanPosition {
  /** the row tag, e.g. `ScanTrunkSystem` */
  tag: string;
  /** the hold flag, for systems, departments and sites; undefined for channel rows */
  hold: boolean | undefined;
  /** the wrapped `.hpd` record */
  record: TabRecord;
}

export interface AppData {
  mode: string | undefined;
  systemHold: string | undefined;
  deptHold: string | undefined;
  scanListType: string | undefined;
  /** the favorites list name of `ScanListType` */
  scanListName: string | undefined;
  positions: ScanPosition[];
  /** `SearchWithScan` System Index (FS2 p.49) */
  searchWithScanIndex: string | undefined;
  /**
   * `CustomSearch` bank 0-9 and frequency. FS2 p.49 gives the frequency range as
   * `0x00250000 - 0x13000000` without a unit; it is kept as written.
   */
  customSearch: { bank: string; frequency: string } | undefined;
  /** `QuickSearch` frequency, kept as written (see `customSearch`) */
  quickSearchFrequency: string | undefined;
  /** `ToneOut` channel 1-32 (here a resume position, not the profile.cfg setting of the same tag) */
  toneOutChannel: string | undefined;
  /** whether a `CloseCall` row is present */
  closeCall: boolean;
  /** rows this package does not know, as read */
  other: TabRecord[];
}

/** Unwraps a scan-position row; undefined for any other row. */
export function readScanPosition(rec: TabRecord): ScanPosition | undefined {
  const held = HELD_ROWS[rec.tag];
  if (held !== undefined) {
    const [hold = "", tag = "", ...fields] = rec.fields;
    return { tag: rec.tag, hold: hold === "On", record: { tag, fields } };
  }
  if (PLAIN_ROWS[rec.tag] !== undefined) {
    const [tag = "", ...fields] = rec.fields;
    return { tag: rec.tag, hold: undefined, record: { tag, fields } };
  }
  return undefined;
}

/** Wraps an `.hpd` record as a scan-position row. */
export function scanPositionRecord(p: ScanPosition): TabRecord {
  const head = p.hold === undefined ? [] : [p.hold ? "On" : "Off"];
  return { tag: p.tag, fields: [...head, p.record.tag, ...p.record.fields] };
}

export function parseAppData(text: string): AppData {
  const out: AppData = {
    mode: undefined,
    systemHold: undefined,
    deptHold: undefined,
    scanListType: undefined,
    scanListName: undefined,
    positions: [],
    searchWithScanIndex: undefined,
    customSearch: undefined,
    quickSearchFrequency: undefined,
    toneOutChannel: undefined,
    closeCall: false,
    other: [],
  };
  for (const rec of splitHeader(parseTabDocument(text)).body) {
    const f = rec.fields;
    const pos = readScanPosition(rec);
    if (pos) {
      out.positions.push(pos);
      continue;
    }
    switch (rec.tag) {
      case "ModeInfo":
        [out.mode, out.systemHold, out.deptHold] = [f[0], f[1], f[2]];
        break;
      case "ScanListType":
        [out.scanListType, out.scanListName] = [f[0], f[1]];
        break;
      case "SearchWithScan":
        out.searchWithScanIndex = f[0];
        break;
      case "CustomSearch":
        out.customSearch = { bank: f[0] ?? "", frequency: f[1] ?? "" };
        break;
      case "QuickSearch":
        out.quickSearchFrequency = f[0];
        break;
      case "ToneOut":
        out.toneOutChannel = f[0];
        break;
      case "CloseCall":
        out.closeCall = true;
        break;
      default:
        out.other.push(rec);
    }
  }
  return out;
}
