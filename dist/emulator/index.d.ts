/**
 * uniden-api/emulator: a software radio that answers the remote protocol as a real one does.
 * Browser-safe, loadable on demand. `createEmulator` returns a `RadioPort` to open like a USB
 * radio and the model behind it for tests and demos.
 */
import type { EnumsFile, MenuTree } from "../data/types.js";
import type { RadioPort, RadioPortInfo, RadioPortOpenOptions } from "../core/port.js";
import { EmulatedRadio, type ScreenKind, type Timers, type Timing } from "./radio.js";
import { type Scenario } from "./scenario.js";
export type { Scenario, ScenarioChannel, ScenarioDepartment, ScenarioList, ScenarioSettings, ScenarioSite, ScenarioSystem } from "./scenario.js";
export { SYNTHETIC_SCENARIO } from "./scenario.js";
export type { ScreenKind, Timers, Timing } from "./radio.js";
export { DEFAULT_TIMING, EmulatedRadio } from "./radio.js";
export { MenuEngine } from "./menu.js";
export { recordScenario, type RecordOptions } from "./record.js";
export { AUF_BLOCK, MAX_RECORDINGS, SAMPLE_RATE, recordingFile, silence, type CallAudio, type CallDetails, type Recording } from "./audio.js";
import type { CallAudio } from "./audio.js";
export * as render from "./render.js";
export declare const EMULATOR_MODELS: readonly ["SDS100"];
export type EmulatorModel = (typeof EMULATOR_MODELS)[number];
export interface EmulatorOptions {
    model?: EmulatorModel;
    firmware?: string;
    scenario?: Scenario;
    clock?: () => number;
    timers?: Timers;
    timing?: Partial<Timing>;
    seed?: number;
    /** Milliseconds a reply takes to come back; default 5. */
    replyDelayMs?: number;
    menuTree?: MenuTree;
    enums?: EnumsFile;
    /**
     * Each call's audio, 16-bit mono PCM at 8 kHz (its length sets how long the call lasts); silence when absent
     * or null. The radio records every call while the audio feed (AUF) is on and hands the WAVs over as an SDS100 does.
     */
    callAudio?: CallAudio;
}
/** The port the emulator answers on: a RadioPort whose writes are command lines and whose reads are replies. */
export declare class EmulatorPort implements RadioPort {
    readonly radio: EmulatedRadio;
    private opened;
    private carry;
    private readableStream;
    private writableStream;
    private controller;
    private readonly delay;
    private readonly timers;
    private pending;
    constructor(radio: EmulatedRadio, options?: {
        replyDelayMs?: number;
        timers?: Timers;
    });
    get readable(): ReadableStream<Uint8Array> | null;
    get writable(): WritableStream<Uint8Array> | null;
    getInfo(): RadioPortInfo;
    open(_options?: RadioPortOpenOptions): Promise<void>;
    /** Pushes bytes to the reader directly (push streams). */
    emit(text: string): void;
    private onWrite;
    close(): Promise<void>;
}
export interface Emulator {
    port: EmulatorPort;
    radio: EmulatedRadio;
    /** The screen kind now (scanning, func, menu, popup, hold, knob, program, quick-key-nav). */
    screen(): ScreenKind;
    onScreen(listener: (kind: ScreenKind) => void): () => void;
    stop(): void;
}
export declare function createEmulator(options?: EmulatorOptions): Emulator;
//# sourceMappingURL=index.d.ts.map