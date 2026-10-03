/**
 * uniden-api/data: the protocol as data. Every command, every value range, every menu tree,
 * the glyph map and the scan-state rules, generated from the private research workshop and
 * published here as both TypeScript and JSON. Nothing in the JSON files is edited by hand.
 */
import commandsJson from "./commands.json" with { type: "json" };
import modelsJson from "./models.json" with { type: "json" };
import scanStateJson from "./scan-state.json" with { type: "json" };
import enumsJson from "./enums.json" with { type: "json" };
import type { CommandRecord, CommandsFile, EnumsFile, Model, ModelRecord, ModelsFile, ScanStateFile } from "./types.js";

export type * from "./types.js";

/** The radios this data describes. Detected at run time with MDL and VER; never assumed equal. */
export const MODELS = ["SDS100", "SDS150", "SDS200", "BCD436HP", "BCD536HP"] as const satisfies readonly Model[];

// TypeScript infers the JSON files' literal shapes, which widen enum-like strings to `string`,
// so the generated files are brought in through `unknown` and typed by the schema types here.
// The generator and the validator in the research workshop guarantee the shape.
export const COMMANDS_FILE = commandsJson as unknown as CommandsFile;
export const COMMANDS: readonly CommandRecord[] = COMMANDS_FILE.commands;
export const MODELS_FILE = modelsJson as unknown as ModelsFile;
export const MODEL_RECORDS: readonly ModelRecord[] = MODELS_FILE.models;
export const SCAN_STATE_FILE = scanStateJson as unknown as ScanStateFile;
/** The GSI fold rules: which screens and modes mean what, which elements carry names and holds. */
export const SCAN_RULES = SCAN_STATE_FILE;
/** Attribute values that mean "no reading", replaced in the document with display text. */
export const SENTINELS = Object.values(SCAN_STATE_FILE.sentinels);
/** Keys, targets, list kinds, menu ids, modes, analyses, service slots. */
export const ENUMS = enumsJson as unknown as EnumsFile;

const byName = new Map<string, CommandRecord>(COMMANDS.map((c) => [c.name, c]));

/** The record for a wire name, exact case (`VOL` and `vol` would be different commands). */
export function commandByName(name: string): CommandRecord | undefined {
  return byName.get(name);
}

/** Whether a command is on the deny list (the library refuses it unless the caller opts in). */
export function isDenied(name: string): boolean {
  return byName.get(name)?.denylist === true;
}

/** The worst effect any form of a command has. */
export function worstEffect(record: CommandRecord): CommandRecord["forms"][number]["effect"] {
  const order = ["read-only", "reversible", "setting", "destructive", "hazardous"] as const;
  let worst = 0;
  for (const f of record.forms) worst = Math.max(worst, order.indexOf(f.effect));
  return order[worst] ?? "read-only";
}

/** The commands a model is known or documented to answer. */
export function commandsForModel(model: Model): CommandRecord[] {
  return COMMANDS.filter((c) => {
    const s = c.models[model]?.status;
    return s === "measured" || s === "documented" || s === "reported";
  });
}
