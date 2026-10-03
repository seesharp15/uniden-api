/**
 * uniden-api/data: the protocol as data. Every command, every value range, every menu tree,
 * the glyph map and the scan-state rules, generated from the private research workshop and
 * published here as both TypeScript and JSON.
 *
 * Pre-release placeholder: the data set arrives in Phase 1.
 */

/** The radios this data describes. Detected at run time with MDL and VER; never assumed equal. */
export const MODELS = ["SDS100", "SDS150", "SDS200", "BCD436HP", "BCD536HP"] as const;
export type Model = (typeof MODELS)[number];

/** How a fact is known. A claim moves up only with evidence attached. */
export type Confidence = "measured" | "documented" | "inferred" | "conflicting";

/** What sending a command does to the radio. A read-only connection refuses anything but `read-only`. */
export type EffectClass =
  | "read-only"
  | "reversible" // a key press or navigation that can be undone the same way
  | "setting" // changes a persisted setting
  | "destructive" // deletes, clears or writes data
  | "hazardous"; // drops the port, needs a power cycle, reboots or enters a mode with no exit
