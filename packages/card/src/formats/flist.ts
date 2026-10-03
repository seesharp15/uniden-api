/**
 * `favorites_lists/f_list.cfg`: the index of favorites lists, one `F-List` row per list (FS2 p.29).
 */
import { headerRecords, splitHeader } from "../card/header.js";
import { CARD_EOL } from "../card/text.js";
import { getField, newRecord, setField, type Choice, type ColumnSpec, type RecordSchema } from "./columns.js";
import { NUMBER_TAGS_99, ON_OFF, QUICK_KEYS, YES_NO } from "./enums.js";
import { parseTabDocument, serializeTabDocument, type TabDocument, type TabRecord } from "./tab.js";

const en = (key: string, label: string, choices: readonly Choice[], def: string): ColumnSpec => ({ key, label, kind: "enum", owner: "user", choices, default: def });

/** FS2 p.29: the `F-List` row, 116 fields. */
export const F_LIST: RecordSchema = {
  tag: "F-List",
  columns: [
    { key: "name", label: "Favorites List Name", kind: "text", owner: "user", max: 64 },
    { key: "fileName", label: "File Name", kind: "text", owner: "system" },
    en("locationControl", "Location Control", YES_NO, "Off"),
    en("monitor", "Monitor", ON_OFF, "Off"),
    en("quickKey", "Quick Key", QUICK_KEYS, "Off"),
    en("numberTag", "Number Tag", NUMBER_TAGS_99, "Off"),
    ...Array.from({ length: 10 }, (_, i) => en(`startupKey${i}`, `Startup Key ${i}`, ON_OFF, "Off")),
    ...Array.from({ length: 100 }, (_, i) => en(`sqk${String(i).padStart(2, "0")}`, `System QK ${String(i).padStart(2, "0")}`, ON_OFF, "On")),
  ],
};

export interface FListFile {
  header: TabRecord[];
  entries: TabRecord[];
  /** rows other than `F-List`, kept after the entries */
  other: TabRecord[];
  eol: TabDocument["eol"];
  trailingNewline: boolean;
}

export function parseFList(text: string): FListFile {
  const doc = parseTabDocument(text);
  const { header, body } = splitHeader(doc);
  const entries: TabRecord[] = [];
  const other: TabRecord[] = [];
  for (const r of body) (r.tag === "F-List" ? entries : other).push(r);
  return { header, entries, other, eol: doc.eol, trailingNewline: doc.trailingNewline };
}

export function serializeFList(f: FListFile): string {
  return serializeTabDocument({ records: [...f.header, ...f.entries, ...f.other], eol: f.eol, trailingNewline: f.trailingNewline });
}

export function newFList(): FListFile {
  return { header: headerRecords(), entries: [], other: [], eol: CARD_EOL, trailingNewline: true };
}

export const flistField = (rec: TabRecord, key: string): string => getField(rec, F_LIST, key);
export const setFlistField = (rec: TabRecord, key: string, value: string): void => {
  setField(rec, F_LIST, key, value);
};
export const newFListEntry = (values: Readonly<Record<string, string>>): TabRecord => newRecord(F_LIST, values);
