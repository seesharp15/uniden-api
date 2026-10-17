/**
 * The emulated SDS100: a state machine that answers the remote command protocol as the real
 * radio does, with the real parser's quirks and the measured timing. Nothing persists; nothing
 * destructive happens; every timer is injectable so tests run on fake time.
 */
import type { EnumsFile, MenuTree } from "../data/types.js";
import { MenuEngine } from "./menu.js";
import { AudioFeed, type CallAudio, type CallDetails } from "./audio.js";
import type { Scenario } from "./scenario.js";
export interface Timing {
    /** How long a popup (holds, Close Call, quick key) shows and swallows the next key. */
    popupMs: number;
    /** How long Func stays lit without another key. */
    funcMs: number;
    /** How long the knob stays in volume or squelch mode without a turn. */
    knobIdleMs: number;
    /** How far GSI trails the screen after a change. 0 turns the lag off. */
    gsiLagMs: number;
    /** How long MSI still describes the previous level after a key. */
    msiLagMs: number;
    /** How long switching a favorites list silences the radio. */
    listLoadMs: number;
    /** How long the radio sits on each channel while sweeping. */
    dwellMs: number;
}
export declare const DEFAULT_TIMING: Timing;
export interface Timers {
    setTimeout(fn: () => void, ms: number): unknown;
    clearTimeout(handle: unknown): void;
}
export interface RadioOptions {
    scenario: Scenario;
    menuTree: MenuTree;
    enums: EnumsFile;
    timing?: Partial<Timing>;
    clock?: () => number;
    timers?: Timers;
    seed?: number;
    /** Each call's audio (audio.ts); silence when absent. */
    callAudio?: CallAudio;
}
export type ScreenKind = "scanning" | "func" | "menu" | "popup" | "hold" | "knob" | "program" | "replay" | "quick-key-nav";
interface Position {
    list: number;
    system: number;
    site: number;
    department: number;
    channel: number;
}
export declare class EmulatedRadio {
    readonly scenario: Scenario;
    readonly menu: MenuEngine;
    readonly timing: Timing;
    readonly settings: Map<string, string>;
    readonly log: string[];
    private readonly clock;
    private readonly timers;
    private readonly random;
    volume: number;
    squelch: number;
    backlight: number;
    func: boolean;
    knob: "volume" | "squelch" | null;
    holds: {
        system: boolean;
        department: boolean;
        site: boolean;
        channel: boolean;
    };
    popup: string[] | null;
    programMode: boolean;
    dir: "Up" | "Down";
    quickKeys: Map<string, "on" | "off">;
    /** System quick keys switched in Set Quick Key Status, by `<list>:<key>`; on unless switched off. */
    readonly systemQuickKeys: Map<string, "on" | "off">;
    services: string[];
    recording: boolean;
    closeCall: string;
    attenuator: boolean;
    receiving: boolean;
    pos: Position;
    /**
     * A call on the channel at `pos`: received until `endsAt`, then held for the channel's delay until
     * `delayUntil`, then scanning resumes. Null while scanning between calls.
     */
    call: {
        endsAt: number;
        delayUntil: number;
        startedAt?: number;
        details?: CallDetails;
        pcm?: Uint8Array | null;
    } | null;
    /** The recordings of calls, and the audio feed (AUF) that hands them over (audio.ts). */
    readonly feed: AudioFeed;
    private readonly callAudio;
    /** Where PSI's pushed documents go: the open port, or null while it is closed. */
    push: ((text: string) => void) | null;
    private pushMs;
    private pushHandle;
    private nextCallAt;
    /** The level the knob steps: the soft key last pressed, for SELECT_MS or while the knob keeps turning it. */
    private selected;
    /** Until when the current channel's alert light shows: through a call, or a while after the channel is landed on. */
    private alertUntil;
    /** When each soft key was last pressed: a second press within SELECT_MS releases its hold. */
    private readonly softKeyAt;
    /** The signal of the call being received, in dBm: each call comes in at its own strength. */
    private callRssi;
    private lastIdleStepAt;
    /** Modulation chosen with Func then soft key 3 (Mod), by site (trunked) or channel (conventional) Index. */
    readonly modulation: Map<number, string>;
    private readonly serviceNames;
    /** Select Service: the row MSV marked, which the next E moves the cursor to (measured, SDS100-BEHAVIOR.md 4.7). */
    private serviceMark;
    /** Lists loading after a monitor toggle: the radio answers nothing until this clears. */
    loadingUntil: number;
    /** The screen as it was gsiLagMs ago, for GSI's lag. */
    private screenChangedAt;
    private lastGsiContext;
    private lastMenuSnapshot;
    private timersHeld;
    private popupHandle;
    private funcHandle;
    private knobHandle;
    private sweepHandle;
    readonly listeners: Set<(kind: ScreenKind) => void>;
    /** Set when a 257-byte line wedged the link: nothing answers until the port reopens. */
    wedged: boolean;
    /** Set when a quick-key toggle popup overlays the screen. */
    private quickKeyNav;
    constructor(options: RadioOptions);
    /** The Index the radio would print for an object: a stable handle, unique across the scenario. */
    private indexOf;
    /**
     * The lists loaded for scanning: monitored in Select Lists to Monitor, and their quick key (if any) on.
     * The two are separate switches on the radio (SDS100-BEHAVIOR.md 1.2).
     */
    private monitored;
    /** Whether the menu shows Select Service (S1=Exit), the service filter. */
    private inServiceScreen;
    /** A service type's slot in SVC's 47 flags, by the name the radio shows (Law Dispatch is PST2, slot 1). */
    private serviceSlot;
    /**
     * A service type's row as Select Service shows it: `---` when no channel of that type is in the lists
     * being scanned, otherwise On or Off from the filter (measured: Aircraft :---, Business :On).
     */
    private serviceValue;
    /** Brings Select Service's rows up to date from the filter, before it is drawn or read. */
    private refreshServiceRows;
    /** Select Lists to Monitor: the list's switch; turning it on also turns its own quick key on (measured, SDS100-BEHAVIOR.md 1.2). */
    private setMonitor;
    /** A quick key's state as FQK reports it: 0 no monitored list has it, 1 its list is monitored but the key is off, 2 on. */
    private quickKeyState;
    /** Whether a channel survives the filters: its service type on in Select Service Types, nothing on its path avoided. */
    private scannable;
    /** Nothing survives the filters: the radio shows Scan Mode / Nothing to Scan (SDS100-BEHAVIOR.md 1.6). */
    private nothingToScan;
    private firstPosition;
    private at;
    /** The scenario objects at a position, for any list (not only the monitored ones). */
    private channelsInScope;
    /** How long the radio scans between calls: two to seven seconds. */
    private idleGap;
    /** A call comes in on a channel the holds allow (the held channel itself under a channel hold). */
    private startCall;
    /** A call that ran its course, recorded while the audio feed is on (AUF hands it over). */
    private recordCall;
    /**
     * PSI,<ms>: the ScannerInfo document (GSI's) pushed every `ms` until PSI,0 or the port closes (measured on
     * the SDS100: PSI,250 pushes every 250 ms). The first comes at once, in place of a reply.
     */
    setPush(ms: number): void;
    /** Between calls the radio sweeps: the sites of a trunked system (unless a site is held), then the next system. */
    private idleStep;
    /** One beat of scanning: a call runs its course, or the sweep moves on until the next call comes in. */
    private tick;
    /** NXT, PRV and the knob in a hold: the next channel in the held department, or the next department of the held system. */
    private step;
    /**
     * The knob at a level: the next or previous system (of the lists being scanned), department (of the
     * system) or channel (of the department). Lower levels follow: a new system puts the held department and
     * channel on its first ones, a new department its first channel (the owner, 2026-10-03).
     */
    private stepLevel;
    /**
     * System, Dept or Channel (the owner, 2026-10-03): a level not held goes on hold and is selected; pressed
     * again within SELECT_MS the hold comes off; later, it is selected again (nothing on screen changes), so
     * the knob steps that level.
     */
    private softKey;
    private sweep;
    /** The menu's Set FL Quick Key for each list starts at the scenario's quick key. */
    private seedQuickKeySettings;
    private quickKeySettingKey;
    /** A quick key chosen in Manage Favorites takes effect: the F0 row shows it and Quick Key Navigation toggles it. */
    private syncQuickKeys;
    screenKind(): ScreenKind;
    private touch;
    /** Tells listeners the screen moved on (scanning, a call) without restarting GSI's lag. */
    private notify;
    /**
     * A quick-key status row as the specification's example reads (`F0:01234-6*789`, RC2 p.18): a
     * digit where that quick key is assigned, `-` where it is not, `*` on the one being scanned now.
     */
    private qkRow;
    private fqkRow;
    private sqkRow;
    private dqkRow;
    private scanScreenLines;
    /**
     * Scan Mode / Nothing to Scan, byte for byte as the radio sends it: some of its text sits in the
     * style fields (SDS100-BEHAVIOR.md 1.6, captures/2026-10-03-menu-edits/08-load-on-exit.json).
     */
    private nothingToScanSts;
    /** Whether the screen shows a channel: during a call and its delay, and always under a channel hold. */
    private showsChannel;
    /** A channel's service type (an RR tag id) by the name the radio shows: 2 is Law Dispatch. */
    private serviceName;
    sts(): string;
    private gsiContext;
    private property;
    /** The signal of the call as the radio's 0-5 Sig and its two meter glyphs, from its RSSI. */
    private signalLevel;
    private signalGlyphs;
    /**
     * The alert light (GSI A_Led): the color of the channel just selected (a call on it, the knob or a
     * channel hold landing on it), if its favorites list gives it one, lit for the pattern: On steady, Slow Blink once a second, Fast Blink twice a second. Off otherwise. How fast the radio blinks, and whether A_Led itself blinks, are not measured.
     */
    private alertLight;
    /** GSI trails the screen by gsiLagMs: within that window the previous context is reported. */
    gsi(): string;
    msi(): string;
    private glt;
    private flash;
    private lightFunc;
    private armKnob;
    press(key: string, mode?: string): void;
    /**
     * Func then soft key 3 (Mod): the next modulation for the site being scanned (trunked: AUTO, NFM, FM)
     * or the channel on screen (conventional: AUTO, AM, NFM, FM, WFM, FMB). The popup is this emulator's
     * guess at how the radio shows it; it has not been captured.
     */
    private cycleModulation;
    /**
     * A hold on or off. Only a site hold flashes a popup ("Site Hold On"); system, department and channel
     * holds have none, only the held row highlighted (the owner, 2026-10-03). Releasing a hold lets the
     * scanning carry on.
     */
    private setHold;
    /**
     * A channel hold taken between calls lands on a channel of the department being scanned (the last
     * call's), picked at random among those the filters let through (the owner, 2026-10-03); during a call
     * it holds that call's channel. A department with a single channel holds that one.
     */
    private landOnChannel;
    /** Quick Key Navigation: digits build a quick key 1-99, E takes it and toggles the list, Menu or Avoid leaves. */
    private quickKeyNavKey;
    private menuKey;
    private enterMenuEntry;
    private menuChanged;
    /** One command line (without its CR) to one reply (without its CR), or null for silence. */
    reply(line: string): string | null;
    /** Resets to the scenario's starting state; keeps nothing. */
    reset(): void;
    snapshot(): Record<string, unknown>;
    restore(state: Record<string, unknown>): void;
    /** Clears every timer. */
    stop(): void;
}
export {};
//# sourceMappingURL=radio.d.ts.map