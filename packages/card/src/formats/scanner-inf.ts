/**
 * `scanner.inf`: what the scanner says about itself, one `Scanner` row (FS2 p.18). The scanner
 * writes this file; a PC application reads it.
 */
import { headerRecords } from "../card/header.js";
import { newTabDocument, parseTabDocument, serializeTabDocument, type TabRecord } from "./tab.js";

export interface ScannerInfo {
  model: string;
  /** electronic serial number */
  esn: string;
  /** main firmware version (F_Ver); real files end it with a space, which is trimmed here */
  firmwareVersion: string;
  /** R_Ver, "Registry Version" */
  registryVersion: string;
  zipVersion: string;
  cityVersion: string;
  wifiVersion: string;
  /** SCPU_Ver, the sub-CPU */
  subCpuVersion: string;
  /** BT_Ver, the Bluetooth CPU: SDS150 only (V2.00); "" when absent */
  btVersion: string;
  /** whether the file starts with the TargetModel/FormatVersion header */
  hasHeader: boolean;
  /** the `Scanner` row as read */
  row: TabRecord;
}

/** Parses scanner.inf; null when it has no `Scanner` row. */
export function parseScannerInf(text: string): ScannerInfo | null {
  const doc = parseTabDocument(text);
  const row = doc.records.find((r) => r.tag === "Scanner");
  if (!row) return null;
  const f = (i: number): string => (row.fields[i] ?? "").trim();
  return {
    model: f(0),
    esn: f(1),
    firmwareVersion: f(2),
    registryVersion: f(3),
    zipVersion: f(5),
    cityVersion: f(6),
    wifiVersion: f(7),
    subCpuVersion: f(8),
    btVersion: f(9),
    hasHeader: doc.records[0]?.tag === "TargetModel",
    row,
  };
}

/**
 * Writes a scanner.inf, for an emulator or a test card. Field 5 is a reserve; BT_Ver is written only
 * when it is set (FS2 p.18).
 */
export function formatScannerInf(info: Omit<ScannerInfo, "hasHeader" | "row">): string {
  const fields = [info.model, info.esn, info.firmwareVersion, info.registryVersion, "", info.zipVersion, info.cityVersion, info.wifiVersion, info.subCpuVersion];
  if (info.btVersion) fields.push(info.btVersion);
  return serializeTabDocument(newTabDocument([...headerRecords(), { tag: "Scanner", fields }]));
}
