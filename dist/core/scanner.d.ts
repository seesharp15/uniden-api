/**
 * The typed command layer: one method per thing a radio can be asked, with every argument
 * validated before it is sent (the radio answers OK to arguments it does not understand, so OK
 * is never proof) and every reply parsed into a typed record. The raw escape hatch is
 * `command()`. Multi-step operations that need radio know-how live in `routines.ts`.
 */
import type { CommandClassifier, Connection, RequestOptions } from "./connection.js";
import { type Display } from "./display.js";
import type { Frame } from "./framing.js";
import { type ScanRules, type ScanState } from "./scan-state.js";
import { type SentinelRule, type Snapshot } from "./snapshot.js";
import { type XmlNode } from "./xml.js";
import type { CommandRecord, EnumsFile, ModelRecord } from "../data/types.js";
export interface ScannerData {
    commands: readonly CommandRecord[];
    enums: EnumsFile;
    scanRules: ScanRules;
    sentinels: readonly SentinelRule[];
    models: readonly ModelRecord[];
}
export interface ScannerOptions {
    /** The model when already known (MDL confirms it); drives value ranges. */
    model?: string;
    /** Milliseconds a GSI read may take before it is abandoned; default 5000, capped by the connection's timeout. */
    statusTimeout?: number;
}
/** A handle on an object in the radio's database, as HLD, NXT/PRV and AVD take it. */
export interface Target {
    kind: string;
    index?: string | number;
    parent?: string | number;
    /** When set, the handle is refused if the radio's DB_Counter has changed since it was read. */
    databaseCounter?: number | null;
}
export interface Identity {
    model: string;
    firmware: string;
}
export interface ClockStatus {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
    /** The DST flag exactly as the radio sent it (its encoding is not documented). */
    daylightSaving: string;
    rtcOk: boolean;
    frame: Frame;
}
export interface Location {
    latitude: string;
    longitude: string;
    range: string;
    frame: Frame;
}
export interface ChargeStatus {
    status: number;
    millivolts: number;
    percent: number;
    milliamps: number;
    celsius: number;
    frame: Frame;
}
export interface Confirmation<T> {
    confirmed: boolean;
    observed: T;
    /** Milliseconds spent. */
    waited: number;
    polls: number;
}
export type LevelKind = "VOL" | "SQL";
export interface QuickKeyScope {
    favorites?: number | null;
    system?: number | null;
}
/** Builds the connection's classifier from the command records: effect and deny list per command. */
export declare function classifierFrom(commands: readonly CommandRecord[]): CommandClassifier;
export declare function integer(value: unknown, min: number, max: number, name: string, command?: string): number;
export declare class Scanner {
    readonly connection: Connection;
    readonly data: ScannerData;
    modelHint: string | null;
    private readonly context;
    private readonly statusTimeout;
    /** The newest ScannerInfo the radio pushed (PSI), kept as it arrives. */
    private pushed;
    /** The push interval asked for, in ms; 0 when no push is wanted. */
    private pushInterval;
    private pushArmedAt;
    constructor(connection: Connection, data: ScannerData, options?: ScannerOptions);
    /** Sends any command and returns its reply unchanged. Nothing is retried. */
    command(name: string, parameters?: readonly (string | number)[], options?: RequestOptions): Promise<Frame>;
    /** As `command`, for commands that answer nothing (KAL, PSI, PWF). */
    fire(name: string, parameters?: readonly (string | number)[]): Promise<void>;
    /** Inside a transaction: writes directly without queueing behind other requests. */
    send(name: string, parameters?: readonly (string | number)[], options?: RequestOptions): Promise<Frame>;
    transaction<T>(work: () => T | Promise<T>): Promise<T>;
    model(): Promise<string>;
    firmware(): Promise<string>;
    identity(): Promise<Identity>;
    /** One GSI reading. A busy radio must not stall callers: the read is capped by `statusTimeout`. */
    snapshot(): Promise<Snapshot>;
    /**
     * Has the radio push a ScannerInfo every `intervalMs` (PSI), or stops it with 0. Measured on an SDS100
     * (2026-10-05): PSI,0 stops; PSI,n pushes every n ms, down to PSI,1; a second field is accepted and does
     * nothing. The push stops by itself after about 3 minutes (sdsctl), so `reading` arms it again.
     */
    push(intervalMs: number): Promise<void>;
    /** A raw PSI (a console, say) decides the push from then on: after PSI,0 it is not armed again. */
    followRawPush(name: string, parameters: readonly (string | number)[]): void;
    /** The push interval asked for, in ms; 0 when none. */
    get pushing(): number;
    /** The newest pushed reading if one arrived within `maxAge` ms (three intervals, at least a second), else null. */
    pushedSnapshot(maxAge?: number): Snapshot | null;
    /**
     * The current reading: the newest push while it is fresh, otherwise one GSI read. A push that has gone
     * quiet (the radio's 3-minute stop, a reboot) is armed again, at most every 3 seconds.
     */
    reading(): Promise<Snapshot>;
    /** As `snapshot`, inside a transaction the caller holds. */
    snapshotNow(): Promise<Snapshot>;
    /** The folded scan state: one GSI read, or none when a snapshot is given. Names are carried across readings. */
    state(snapshot?: Snapshot): Promise<ScanState>;
    /** Folds a snapshot already read, keeping the carried names up to date. */
    fold(snapshot: Snapshot): ScanState;
    display(options?: {
        waterfall?: boolean;
    }): Promise<Display>;
    levelRange(kind: LevelKind): Promise<[number, number]>;
    level(kind: LevelKind): Promise<number>;
    setLevel(kind: LevelKind, value: number): Promise<Frame>;
    press(key: string, mode?: string): Promise<Frame>;
    /** Quick-search hold at a frequency in MHz (sent in units of 100 Hz). */
    tune(mhz: number | string): Promise<Frame>;
    jump(mode: string, index?: string | number): Promise<Frame>;
    /** Scanning from the top. */
    scan(): Promise<Frame>;
    jumpTag(favorites: number, system: number, channel: number): Promise<Frame>;
    /** The three positional fields a command takes for a target, validated against the matrix. */
    targetFields(target: Target, command: "HLD" | "NXT" | "PRV" | "AVD"): [string, string, string];
    /** Refuses a handle whose generation has passed. Runs inside a transaction. */
    checkCounter(target: Target): Promise<void>;
    hold(target: Target): Promise<Frame>;
    move(target: Target, direction?: "next" | "previous", count?: number): Promise<Frame>;
    avoid(target: Target, status?: number): Promise<Frame>;
    listItems(kind: string, parent?: string | number | null): Promise<XmlNode[]>;
    private quickScope;
    /** 100 states: 0 absent, 1 off, 2 on. The replies may echo the scope before the states. */
    getQuickKeys(scope?: QuickKeyScope): Promise<number[]>;
    setQuickKeys(states: readonly number[], scope?: QuickKeyScope): Promise<Frame>;
    /** One quick key; the other 99 positions are sent as 0, unchanged. */
    setQuickKey(key: number, enabled: boolean, scope?: QuickKeyScope): Promise<Frame>;
    serviceIds(): string[];
    private parseServices;
    getServices(): Promise<Record<string, boolean>>;
    setServices(flags: readonly (boolean | 0 | 1)[]): Promise<Frame>;
    /** Changes one slot by id (`PST3`) or exact name, preserving the others. */
    setService(service: string, enabled: boolean): Promise<Frame>;
    getClock(): Promise<ClockStatus>;
    setClock(value: {
        year: number;
        month: number;
        day: number;
        hour: number;
        minute: number;
        second: number;
    }, daylightSaving: string | number): Promise<Frame>;
    getLocation(): Promise<Location>;
    /** Degrees, and the range in the radio's own units (miles on the owner's radio; the unit is not documented). */
    setLocation(latitude: number | string, longitude: number | string, range: number | string): Promise<Frame>;
    isRecording(): Promise<boolean>;
    record(enabled?: boolean): Promise<Frame>;
    chargeStatus(): Promise<ChargeStatus>;
    keepAlive(): Promise<void>;
    /** Powers the radio off (a denied command: pass allowDenied) and closes the connection. */
    powerOff(options?: {
        allowDenied?: boolean;
    }): Promise<Frame>;
    openMenu(menu?: string, index?: string | number): Promise<Frame>;
    /**
     * The level the radio shows, every page joined: MSI returns at most 20 items per call with a
     * Footer EOT="0" when more exist, and each call returns the next page, wrapping after the last.
     * Returns null when the radio does not answer and `onTimeout` is `abandon` (a list is loading).
     */
    menu(options?: {
        onTimeout?: "fail" | "abandon";
        timeout?: number;
    }): Promise<XmlNode | null>;
    /** As `menu`, inside a transaction the caller holds. */
    menuNow(options?: {
        onTimeout?: "fail" | "abandon";
        timeout?: number;
    }): Promise<XmlNode | null>;
    /** MSV: chooses the item with that index, takes a value, or enters text (commas become tabs). */
    setMenuValue(value: string | number, options?: {
        reserved?: string;
        timeout?: number;
        onTimeout?: "fail" | "abandon";
    }): Promise<Frame>;
    /** MSB: up one level, or out of the menu with Uniden's spelling RETURN_PREVOUS_MODE. */
    menuBack(options?: {
        exitMenu?: boolean;
        reserved?: string;
        timeout?: number;
        onTimeout?: "fail" | "abandon";
    }): Promise<Frame>;
    checkAnalysis(mode: string, parameters: readonly (string | number)[]): (string | number)[];
    /** Starts an analysis. Only the acknowledged modes answer; the others just start streaming to the frame listeners. */
    startAnalysis(mode: string, parameters?: readonly (string | number)[], options?: {
        allowRemoved?: boolean;
    }): Promise<Frame | null>;
    /** Soft key 1 leaves an analysis and resumes scanning (observed on the SDS100). */
    leaveAnalysis(): Promise<Frame>;
    /** APR is a toggle with no state flag; it is never retried. */
    toggleAnalysisPause(mode: string): Promise<Frame>;
    /** PSI with the given parameters, unvalidated: the specification never defines them. No reply. */
    configurePush(...parameters: (string | number)[]): Promise<void>;
    configureWaterfallPush(onOff: string | number, fftType?: string | number): Promise<void>;
    /** One GWF frame: 240 hex values (sdsctl: one frame per call, not a stream). */
    waterfall(onOff?: string | number, fftType?: string | number): Promise<Frame>;
    /** A binary waterfall frame read by configured length. The 240-byte default is the documented size. */
    waterfallBinary(parameters?: readonly (string | number)[], options?: {
        requestCommand?: string;
        responseCommand?: string;
        payloadBytes?: number;
    }): Promise<Frame>;
    /**
     * Polls `read` (default: the folded state) until `matches` holds or the timeout passes. The
     * radio applies changes on its own schedule, so one read after a command proves nothing.
     * Nothing is resent.
     */
    confirm<T = ScanState>(matches: (observed: T) => boolean, options?: {
        timeout?: number;
        interval?: number;
        read?: () => Promise<T>;
    }): Promise<Confirmation<T>>;
}
//# sourceMappingURL=scanner.d.ts.map