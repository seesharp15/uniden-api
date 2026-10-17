import type { Scanner } from "./scanner.js";
import { type ScanState } from "./scan-state.js";
import type { Snapshot } from "./snapshot.js";
import { type XmlNode } from "./xml.js";
export type HoldKind = "system" | "department" | "site" | "channel";
export interface HoldResult {
    kind: HoldKind;
    enabled: boolean;
    /** Whether the radio reported the hold in the wanted state within the timeout. */
    confirmed: boolean;
    observed: boolean | null;
    /** False when the radio already had the wanted state and nothing was sent. */
    changed: boolean;
    waited: number;
    state: ScanState;
}
/** Reads snapshots inside the caller's transaction until `matches` holds or the window passes. */
export declare function waitForSnapshot(scanner: Scanner, matches: (s: Snapshot) => boolean, options?: {
    timeout?: number;
    interval?: number;
}): Promise<Snapshot>;
/**
 * Sets or releases a hold and reports whether the radio confirmed it. HLD engages a hold; the
 * soft keys release one (site is the department key under the Function layer). A state that
 * already matches sends nothing. A release is confirmed once Hold is no longer "On" (the element
 * may disappear rather than read "Off") or, for a parked radio, once it moves to another object.
 * Runs inside its own transaction.
 */
export declare function applyHold(scanner: Scanner, kind: HoldKind, enabled: boolean, options?: {
    timeout?: number;
}): Promise<HoldResult>;
export interface ResumeResult {
    changed: boolean;
    confirmed: boolean;
    steps: string[];
    elapsed: number;
    state: ScanState;
}
/**
 * Returns the radio to scanning: nothing is sent if it already is; otherwise menus, analyses,
 * replays and holds are peeled off one layer at a time, outermost first (only the outermost is
 * visible), each confirmed with GSI, with a mode jump as the last resort.
 */
export declare function resumeScan(scanner: Scanner, options?: {
    timeout?: number;
}): Promise<ResumeResult>;
export interface MonitorItem {
    index: string;
    name: string;
    value: string;
    /** True for On, false for Off, null for anything else (never guessed). */
    enabled: boolean | null;
}
export declare function monitorItem(item: XmlNode): MonitorItem;
/** Reads the Select Lists to Monitor menu (every favorites list, quick key or not), then backs out. */
export declare function monitorLists(scanner: Scanner): Promise<MonitorItem[]>;
export interface MonitorOutcome extends MonitorItem {
    changed: boolean;
    confirmed: boolean;
    reconciled: boolean;
    message: string | null;
    waited: number;
    polls: number;
}
/**
 * Switches a favorites list on or off through the monitor menu and waits for the radio to report
 * it. The radio answers MSV only when the load finishes (up to a minute or two), so the reply is
 * abandoned and the menu is polled instead. Selecting toggles, so a list already in the wanted
 * state is left alone. If the menu never confirms, the state is reconciled from what the radio
 * is scanning. `observe` receives progress.
 */
export declare function setListMonitor(scanner: Scanner, index: string | number, enabled: boolean, options?: {
    timeout?: number;
    interval?: number;
    reconcile?: number;
    acknowledge?: number;
    observe?: (progress: {
        name?: string;
        message?: string;
    }) => void;
}): Promise<MonitorOutcome>;
/** Exits the menu, retrying until the radio answers; any reply, a refusal included, means it is out. */
export declare function leaveMenu(scanner: Scanner, options?: {
    timeout?: number;
    interval?: number;
    patience?: number;
}): Promise<boolean>;
/**
 * Infers whether a list is enabled from the favorites list the radio reports scanning. Landing on
 * it means on. Cycling back to a list already seen without landing on it means off, or that
 * everything in it is avoided; the message says so.
 */
export declare function reconcileMonitor(scanner: Scanner, name: string, options?: {
    timeout?: number;
    interval?: number;
}): Promise<{
    enabled: boolean | null;
    reconciled: boolean;
    message: string;
}>;
/**
 * Flips an On/Off row (Select Service Types, Select Lists to Monitor) by moving the radio's
 * cursor to it with MSV, reading the screen back to check the row's name, and pressing E.
 * A `---` row (a type with no channels) is not switched. Returns the row's new value as read
 * back from the menu, or null when the menu did not report it.
 */
export declare function switchOnOffRow(scanner: Scanner, rowName: string, options?: {
    timeout?: number;
}): Promise<{
    before: string | null;
    after: string | null;
    switched: boolean;
}>;
/** One recording fed out by the radio, whole. */
export interface Recording {
    /** The radio's file name, `yyyy-MM-dd_HH-mm-ss.wav`. */
    name: string;
    /** Its size as INFO gave it, in bytes. */
    size: number;
    /** INFO's date, `MM/dd/yyyy HH:mm:ss`, on the radio's clock. */
    date: string;
    /** The WAV file. */
    wav: Uint8Array;
}
/** The audio feed (AUF STS): on, off, or null when the radio does not say. */
export declare function audioFeedState(scanner: Scanner): Promise<boolean | null>;
/**
 * Turns the HomePatrol audio feed on or off (AUF STS). While it is on, the radio's Replay and User
 * Rec are off, and each recording `pullRecording` takes is deleted from the radio.
 */
export declare function setAudioFeed(scanner: Scanner, on: boolean): Promise<void>;
/**
 * The next recording off the radio through the audio feed, or null when none is waiting. Measured on
 * an SDS100 1.23.15 (2026-10-05), as HPe-rc runs it: INFO names the file; INFO ACK (no reply) accepts
 * it; DATA sends block 1 and each DATA ACK the next, 2048 bytes as hex, until EOT; a last DATA ACK
 * closes it, and the radio deletes it. A transfer left open (INFO answers NG or ERR with the feed on) is
 * cleared with STS OFF then ON; with the feed off the pull is refused. Each exchange is its own request, so other commands go between blocks.
 */
/** What INFO says of the next recording, waiting on the radio. */
export interface RecordingInfo {
    name: string;
    size: number;
    /** As the radio writes it: MM/dd/yyyy HH:mm:ss, by the radio's clock. */
    date: string;
}
/**
 * The next recording's name, size and time, without taking it, or null when none is waiting. The radio
 * hands recordings out oldest first (measured on an SDS100 1.23.15, 2026-10-06), so this is the oldest
 * one it holds. INFO opens a transfer, so the feed is turned off and on again after it: a second INFO
 * names the same file.
 */
export declare function peekRecording(scanner: Scanner): Promise<RecordingInfo | null>;
/**
 * Drops the next recording without sending it (INFO, then INFO CAN, which gets no reply), or null when
 * none is waiting, or, with `before`, when the next one is not older than that. Measured on an SDS100 1.23.15 (2026-10-06): the next INFO names the file after it.
 */
export declare function skipRecording(scanner: Scanner, options?: {
    before?: string;
}): Promise<RecordingInfo | null>;
/** When a recording started, from the radio's name for it (2026-10-05_21-51-47.wav), as yyyyMMddHHmmss; "" when the name says nothing. */
export declare const startedAt: (name: string) => string;
export declare function pullRecording(scanner: Scanner, options?: {
    retries?: number;
}): Promise<Recording | null>;
//# sourceMappingURL=routines.d.ts.map