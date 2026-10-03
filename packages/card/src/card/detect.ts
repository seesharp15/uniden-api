/**
 * Reading what is on a card: what scanner wrote it, which favorites lists it holds, how old its
 * database is, and the text files an editor imports.
 */
import { flistField, parseFList } from "../formats/flist.js";
import { parseHpdbConfig } from "../formats/hpdb.js";
import { parseScannerInf, type ScannerInfo } from "../formats/scanner-inf.js";
import type { CardAdapter } from "./adapter.js";
import { APP_DATA_CFG, DISCOVERY_CFG, F_LIST_CFG, FAVORITES_DIR, FIRMWARE_DIR, HPDB_CFG, HPDB_DIR, PROFILE_CFG, SCANNER_INF } from "./layout.js";

export interface CardListInfo {
  name: string;
  fileName: string;
  monitor: boolean;
  /** the file's size, or null when the file is missing */
  size: number | null;
}

export interface CardInfo {
  scanner: ScannerInfo | null;
  hpdbDate: string | null;
  hpdbStates: number;
  lists: CardListInfo[];
  firmware: string[];
  hasAppData: boolean;
  freeSpace: number | null;
  warnings: string[];
}

/** What a card holds, read from scanner.inf, hpdb.cfg, f_list.cfg and the folder listings. */
export async function detectCard(card: CardAdapter): Promise<CardInfo> {
  const warnings: string[] = [];
  const infText = await card.readText(SCANNER_INF);
  const scanner = infText === null ? null : parseScannerInf(infText);
  if (infText === null) warnings.push("scanner.inf not found: this folder does not look like a scanner card");
  let hpdbDate: string | null = null;
  let hpdbStates = 0;
  const cfg = await card.readText(HPDB_CFG);
  if (cfg !== null) {
    const c = parseHpdbConfig(cfg);
    hpdbDate = c.dateModified;
    hpdbStates = c.states.length;
  }
  const lists: CardListInfo[] = [];
  const flist = await card.readText(F_LIST_CFG);
  if (flist !== null) {
    const entries = await card.list(FAVORITES_DIR);
    for (const r of parseFList(flist).entries) {
      const fileName = flistField(r, "fileName");
      const file = entries.find((e) => e.kind === "file" && e.name.toLowerCase() === fileName.toLowerCase());
      if (!file) warnings.push(`f_list.cfg names ${fileName}, which is not on the card`);
      lists.push({ name: flistField(r, "name"), fileName, monitor: flistField(r, "monitor") === "On", size: file?.size ?? null });
    }
  }
  const firmware = (await card.list(FIRMWARE_DIR)).filter((e) => e.kind === "file").map((e) => e.name);
  const freeSpace = card.freeSpace ? await card.freeSpace() : null;
  return { scanner, hpdbDate, hpdbStates, lists, firmware, hasAppData: await card.exists(APP_DATA_CFG), freeSpace, warnings };
}

/**
 * The text files an editor imports: scanner.inf, profile.cfg, discvery.cfg, app_data.cfg, f_list.cfg,
 * hpdb.cfg, every favorites list and every avoid file. State database files are left out (they are
 * large; read them with `indexHpdb`).
 */
export async function readCardFiles(card: CardAdapter): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const p of [SCANNER_INF, PROFILE_CFG, DISCOVERY_CFG, APP_DATA_CFG, F_LIST_CFG, HPDB_CFG]) {
    const t = await card.readText(p);
    if (t !== null) out[p] = t;
  }
  const readMatching = async (dir: string, re: RegExp): Promise<void> => {
    for (const e of await card.list(dir)) {
      if (e.kind !== "file" || !re.test(e.name)) continue;
      const t = await card.readText(`${dir}/${e.name}`);
      if (t !== null) out[`${dir}/${e.name}`] = t;
    }
  };
  await readMatching(FAVORITES_DIR, /\.hpd$/i);
  await readMatching(HPDB_DIR, /\.avd$/i);
  return out;
}

/** The text logs under `discovery` or `activity_log` (audio stays on the card). */
export async function readLogFiles(card: CardAdapter, root: "discovery" | "activity_log"): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const walk = async (dir: string): Promise<void> => {
    for (const e of await card.list(dir)) {
      const p = `${dir}/${e.name}`;
      if (e.kind === "dir") await walk(p);
      else if (/\.log$/i.test(e.name)) {
        const t = await card.readText(p);
        if (t !== null) out[p] = t;
      }
    }
  };
  await walk(root);
  return out;
}

/** A reader over a card's HPDB folder, for `indexHpdb`. */
export function hpdbReader(card: CardAdapter): (name: string) => Promise<string | undefined> {
  return async (name) => (await card.readText(`${HPDB_DIR}/${name}`)) ?? undefined;
}
