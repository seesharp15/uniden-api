/**
 * Writing to a card in the order the scanner needs.
 *
 * The rules, applied by {@link writePlan}:
 * 1. Every file is checked before anything on the card changes: ASCII only (FS2 p.6), and data files
 *    start with the TargetModel and FormatVersion lines (FS2 p.10). A plan that fails changes nothing.
 * 2. Requested deletions run first (for example erasing the favorites folder before new lists).
 * 3. The files are written in plan order, except `HPDB/hpdb.cfg`, which is written last.
 * 4. `app_data.cfg` is deleted after the writes. FS2 p.3: a PC application must delete it when it
 *    writes program data to the scanner.
 * 5. Every written file is read back and compared.
 */
import { dirnameOf, type CardAdapter } from "./adapter.js";
import { hasHeaderLines } from "./header.js";
import { APP_DATA_CFG, HPDB_CFG } from "./layout.js";
import { firstInvalidCardChar } from "./text.js";

export interface CardWrite {
  /** relative to the BCDx36HP folder */
  path: string;
  text: string;
}

export interface CardWritePlan {
  writes: CardWrite[];
  /** paths to delete before writing; `dir/*` deletes everything in a folder */
  deletes?: string[];
}

export interface WriteProgress {
  stage: string;
  done: number;
  total: number;
}

export interface WriteOptions {
  onProgress?: (p: WriteProgress) => void;
  /** read every written file back and compare (default true) */
  verify?: boolean;
}

export interface WriteResult {
  written: string[];
  deleted: string[];
  verified: boolean;
  mismatches: string[];
}

export class CardWriteError extends Error {
  override name = "CardWriteError";
}

/** Files that must start with the header lines (FS2 p.10). */
const DATA_FILE = /\.(cfg|hpd|avd|inf)$/i;

/** Why a file may not be written, or null when it may. */
export function checkCardFile(w: CardWrite): string | null {
  const bad = firstInvalidCardChar(w.text);
  if (bad >= 0) {
    const code = w.text.charCodeAt(bad).toString(16).padStart(4, "0");
    return `${w.path}: character U+${code} at offset ${bad} is not printable ASCII (FS2 p.6)`;
  }
  if (DATA_FILE.test(w.path) && !hasHeaderLines(w.text)) return `${w.path}: does not start with the TargetModel and FormatVersion lines (FS2 p.10)`;
  return null;
}

const samePath = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

/**
 * The plan in the order it is applied: deletions, writes with hpdb.cfg last, then the deletion of
 * app_data.cfg when anything is written.
 */
// UNVERIFIED: re-derive from FS2 p.3
// FS2 p.3 requires deleting app_data.cfg but gives no order, and says nothing about writing
// hpdb.cfg last. Both orders are this package's rule: the scanner should never find a database
// index that names state files not yet written, or a resume file left over from before the write.
export function orderPlan(plan: CardWritePlan): { deletes: string[]; writes: CardWrite[]; finalDeletes: string[] } {
  const writes = [...plan.writes.filter((w) => !samePath(w.path, HPDB_CFG)), ...plan.writes.filter((w) => samePath(w.path, HPDB_CFG))];
  return { deletes: [...(plan.deletes ?? [])], writes, finalDeletes: writes.length > 0 ? [APP_DATA_CFG] : [] };
}

/** Applies a plan to a card. Throws {@link CardWriteError} before touching the card when a file is invalid. */
export async function writePlan(card: CardAdapter, plan: CardWritePlan, opts: WriteOptions = {}): Promise<WriteResult> {
  const problems: string[] = [];
  for (const w of plan.writes) {
    if (samePath(w.path, APP_DATA_CFG)) problems.push(`${w.path}: the scanner writes this file; a PC application deletes it (FS2 p.3)`);
    const p = checkCardFile(w);
    if (p) problems.push(p);
  }
  if (problems.length > 0) throw new CardWriteError(problems.join("\n"));

  const { deletes, writes, finalDeletes } = orderPlan(plan);
  const verify = opts.verify ?? true;
  const total = deletes.length + writes.length + finalDeletes.length + (verify ? 1 : 0);
  let done = 0;
  const tick = (stage: string): void => opts.onProgress?.({ stage, done: ++done, total });
  const deleted: string[] = [];

  const remove = async (d: string): Promise<void> => {
    if (d.endsWith("/*")) {
      const dir = d.slice(0, -2);
      for (const e of await card.list(dir)) {
        await card.remove(`${dir}/${e.name}`);
        deleted.push(`${dir}/${e.name}`);
      }
    } else if (await card.exists(d)) {
      await card.remove(d);
      deleted.push(d);
    }
    tick(`Deleting ${d}`);
  };

  for (const d of deletes) await remove(d);
  const written: string[] = [];
  for (const w of writes) {
    const dir = dirnameOf(w.path);
    if (dir) await card.mkdir(dir);
    await card.writeText(w.path, w.text);
    written.push(w.path);
    tick(`Writing ${w.path}`);
  }
  for (const d of finalDeletes) await remove(d);

  const mismatches: string[] = [];
  if (verify) {
    for (const w of writes) if ((await card.readText(w.path)) !== w.text) mismatches.push(w.path);
    tick("Verifying");
  }
  return { written, deleted, verified: verify && mismatches.length === 0, mismatches };
}
