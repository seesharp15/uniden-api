/**
 * What the radio is doing, folded from one snapshot by rules that live in the data package, so
 * every implementation agrees. The radio stops reporting elements it has not changed (a menu
 * or an analysis screen names no list, system, department or site), so names are carried from
 * earlier readings and listed in `stale`. A name is never carried over an element the radio IS
 * reporting, even one reported without a Name: it may be a different object reported by Index
 * alone (the unnamed-department sentinel is Index 4294967295).
 */
import type { Snapshot } from "./snapshot.js";
export interface ScanRule {
    state: string;
    screens?: string[];
    modes?: string[];
    elements?: string[];
    mode_contains?: string;
    any_hold?: boolean;
    reason: string | null;
    reason_takes_mode?: boolean;
}
export interface ScanRules {
    classify: ScanRule[];
    unknownReason: {
        nothing: string;
        unrecognised: string;
    };
    channelTags: string[];
    retainedElements: Record<string, string>;
    retained: string[];
    holdLevels: string[];
    scanningState: string;
    sweepingScreens: string[];
    noRssi?: string;
}
export interface ScanState {
    state: string;
    scanning: boolean;
    reason: string | null;
    mode: string | null;
    screen: string | null;
    in_menu: boolean;
    holds: Record<string, boolean | null>;
    favorites_list: string | null;
    system: string | null;
    department: string | null;
    site: string | null;
    channel: string | null;
    frequency: string | null;
    stale: string[];
    rssi: {
        dbm: number | null;
        text: string;
    };
    signal: number | null;
    function: boolean | null;
    recording: boolean | null;
    database_counter: number | null;
    /** Seconds since the epoch, as RadioFreq's shape has it. */
    at: number;
    /** Object identity for `movedFrom`; not part of the published shape. */
    position: (string | null)[];
}
export interface FoldOptions {
    /** Names from earlier readings, for elements the radio has stopped reporting. */
    carried?: Record<string, string>;
}
export declare function readScanState(snapshot: Snapshot, rules: ScanRules, options?: FoldOptions): ScanState;
/** Sitting on one object: a channel hold or a hold mode. A system, department or site hold still sweeps. */
export declare function isParked(state: ScanState): boolean;
/** Whether the radio is on a different object than in `other`. */
export declare function movedFrom(state: ScanState, other: ScanState): boolean;
/**
 * Per-connection memory of names from earlier readings, discarded when the database generation
 * (DB_Counter) changes. An absent counter is not a new generation: the analyze screen reports
 * no MonitorList at all.
 */
export declare class ScanContext {
    readonly rules: ScanRules;
    private carried;
    private counter;
    constructor(rules: ScanRules);
    read(snapshot: Snapshot): ScanState;
    forget(): void;
}
//# sourceMappingURL=scan-state.d.ts.map