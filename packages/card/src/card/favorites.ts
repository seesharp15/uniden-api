/**
 * Adding favorites lists to a card: each list is a `favorites_lists/f_nnnnnn.hpd` file with one
 * `F-List` row in `f_list.cfg` naming it (FS2 p.3, p.29).
 *
 * The merge rules: a list whose name matches an existing entry replaces that list's file and keeps
 * the entry's settings; a new list takes the lowest file number not in use, counting both the
 * entries and the files already in the folder, so a stray file is never overwritten.
 */
import { flistField, newFList, newFListEntry, parseFList, serializeFList, setFlistField, type FListFile } from "../formats/flist.js";
import type { CardAdapter } from "./adapter.js";
import { F_LIST_CFG, FAVORITES_DIR, favoritesFileName, lowestFreeFavoritesNumber } from "./layout.js";
import { isValidName } from "./text.js";
import type { CardWrite, CardWritePlan } from "./write.js";

export interface FavoritesListToWrite {
  /** the list name shown on the scanner: printable ASCII, at most 64 characters (FS2 p.6, p.29) */
  name: string;
  /** the .hpd text */
  text: string;
  /**
   * F-List columns to set (`monitor`, `quickKey`, ...). A new entry otherwise takes the column
   * defaults, with `monitor` On so the new list is scanned.
   */
  entry?: Readonly<Record<string, string>>;
}

export interface FavoritesMerge {
  flist: FListFile;
  writes: CardWrite[];
  /** list name to the file name it was given */
  fileNames: Map<string, string>;
}

/**
 * Merges lists into an f_list.cfg (null for a card without one). `existingFiles` are the file names
 * already in the favorites folder.
 */
// UNVERIFIED: re-derive from FS2 p.29
// FS2 gives the F-List row and the f_000001-f_999999 range but no rule for choosing a number or for
// matching an existing list. Matching by exact name and taking the lowest free number is this
// package's rule.
export function mergeFavoritesLists(current: FListFile | null, existingFiles: Iterable<string>, lists: readonly FavoritesListToWrite[]): FavoritesMerge {
  const flist = current ?? newFList();
  const used = new Set<string>([...existingFiles].map((n) => n.toLowerCase()));
  for (const e of flist.entries) used.add(flistField(e, "fileName").toLowerCase());
  const writes: CardWrite[] = [];
  const fileNames = new Map<string, string>();
  const seen = new Set<string>();

  for (const list of lists) {
    if (!isValidName(list.name) || list.name === "") throw new RangeError(`favorites list name ${JSON.stringify(list.name)} is not 1-64 printable ASCII characters`);
    if (seen.has(list.name)) throw new RangeError(`favorites list ${JSON.stringify(list.name)} is given twice`);
    seen.add(list.name);

    let entry = flist.entries.find((e) => flistField(e, "name") === list.name);
    let fileName: string;
    if (entry) {
      fileName = flistField(entry, "fileName");
    } else {
      const n = lowestFreeFavoritesNumber(used);
      if (n === null) throw new RangeError("every favorites file number is in use");
      fileName = favoritesFileName(n);
      used.add(fileName.toLowerCase());
      entry = newFListEntry({ monitor: "On", name: list.name, fileName });
      flist.entries.push(entry);
    }
    for (const [k, v] of Object.entries(list.entry ?? {})) {
      if (k !== "name" && k !== "fileName") setFlistField(entry, k, v);
    }
    fileNames.set(list.name, fileName);
    writes.push({ path: `${FAVORITES_DIR}/${fileName}`, text: list.text });
  }
  writes.push({ path: F_LIST_CFG, text: serializeFList(flist) });
  return { flist, writes, fileNames };
}

/** Reads the card's f_list.cfg and folder and returns the plan that adds or replaces the lists. */
export async function planFavoritesWrite(card: CardAdapter, lists: readonly FavoritesListToWrite[]): Promise<CardWritePlan & { fileNames: Map<string, string> }> {
  const text = await card.readText(F_LIST_CFG);
  const files = (await card.list(FAVORITES_DIR)).filter((e) => e.kind === "file").map((e) => e.name);
  const { writes, fileNames } = mergeFavoritesLists(text === null ? null : parseFList(text), files, lists);
  return { writes, fileNames };
}

/**
 * Removes lists by name: their entries leave f_list.cfg and their files are deleted. Names not on the
 * card are ignored.
 */
export function removeFavoritesLists(current: FListFile, names: readonly string[]): { flist: FListFile; plan: CardWritePlan } {
  const drop = new Set(names);
  const removed = current.entries.filter((e) => drop.has(flistField(e, "name")));
  const flist: FListFile = { ...current, entries: current.entries.filter((e) => !drop.has(flistField(e, "name"))) };
  return {
    flist,
    plan: {
      deletes: removed.map((e) => `${FAVORITES_DIR}/${flistField(e, "fileName")}`),
      writes: [{ path: F_LIST_CFG, text: serializeFList(flist) }],
    },
  };
}
