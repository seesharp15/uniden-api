/**
 * The recorder: builds a scenario from a real radio by walking its lists with GLT, so the
 * emulator can stand in for that radio later. Read-only (GLT, VOL, SQL, MDL, VER only). Names
 * are replaced with generic ones unless asked otherwise, because a scenario that leaves the
 * owner's machine must not carry the owner's list, system, site, department or channel names.
 */
import type { Scanner } from "../core/scanner.js";
import type { Scenario } from "./scenario.js";
export interface RecordOptions {
    /** Replace every name with a generic one (List 1, System 1, ...). Default true. */
    scrubNames?: boolean;
    log?: (line: string) => void;
}
/** Walks favorites lists, systems, sites, departments and channels and returns a scenario. */
export declare function recordScenario(scanner: Scanner, options?: RecordOptions): Promise<Scenario>;
//# sourceMappingURL=record.d.ts.map