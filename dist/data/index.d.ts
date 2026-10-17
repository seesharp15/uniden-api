import type { CommandRecord, CommandsFile, EnumsFile, Model, ModelRecord, ModelsFile, ScanStateFile } from "./types.js";
export type * from "./types.js";
/** The radios this data describes. Detected at run time with MDL and VER; never assumed equal. */
export declare const MODELS: readonly ["SDS100", "SDS150", "SDS200", "BCD436HP", "BCD536HP"];
export declare const COMMANDS_FILE: CommandsFile;
export declare const COMMANDS: readonly CommandRecord[];
export declare const MODELS_FILE: ModelsFile;
export declare const MODEL_RECORDS: readonly ModelRecord[];
export declare const SCAN_STATE_FILE: ScanStateFile;
/** The GSI fold rules: which screens and modes mean what, which elements carry names and holds. */
export declare const SCAN_RULES: ScanStateFile;
/** Attribute values that mean "no reading", replaced in the document with display text. */
export declare const SENTINELS: import("./types.js").SentinelRule[];
/** Keys, targets, list kinds, menu ids, modes, analyses, service slots. */
export declare const ENUMS: EnumsFile;
/** The record for a wire name, exact case (`VOL` and `vol` would be different commands). */
export declare function commandByName(name: string): CommandRecord | undefined;
/** Whether a command is on the deny list (the library refuses it unless the caller opts in). */
export declare function isDenied(name: string): boolean;
/** The worst effect any form of a command has. */
export declare function worstEffect(record: CommandRecord): CommandRecord["forms"][number]["effect"];
/** The commands a model is known or documented to answer. */
export declare function commandsForModel(model: Model): CommandRecord[];
//# sourceMappingURL=index.d.ts.map