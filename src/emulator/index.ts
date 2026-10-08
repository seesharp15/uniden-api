/**
 * uniden-api/emulator: a software radio that answers the remote protocol as a real one does.
 * Browser-safe, loadable on demand. `createEmulator` returns a `RadioPort` to open like a USB
 * radio and the model behind it for tests and demos.
 */
import type { EnumsFile, MenuTree } from "../data/types.js";
import enumsJson from "../data/enums.json" with { type: "json" };
import sds100Menus from "../data/menus/SDS100-1.23.15.json" with { type: "json" };
import { PortError } from "../core/errors.js";
import type { RadioPort, RadioPortInfo, RadioPortOpenOptions } from "../core/port.js";
import { EmulatedRadio, type RadioOptions, type ScreenKind, type Timers, type Timing } from "./radio.js";
import { SYNTHETIC_SCENARIO, type Scenario } from "./scenario.js";

export type { Scenario, ScenarioChannel, ScenarioDepartment, ScenarioList, ScenarioSettings, ScenarioSite, ScenarioSystem } from "./scenario.js";
export { SYNTHETIC_SCENARIO } from "./scenario.js";
export type { ScreenKind, Timers, Timing } from "./radio.js";
export { DEFAULT_TIMING, EmulatedRadio } from "./radio.js";
export { MenuEngine } from "./menu.js";
export { recordScenario, type RecordOptions } from "./record.js";
export { AUF_BLOCK, MAX_RECORDINGS, SAMPLE_RATE, recordingFile, silence, type CallAudio, type CallDetails, type Recording } from "./audio.js";
import type { CallAudio } from "./audio.js";
export * as render from "./render.js";

export const EMULATOR_MODELS = ["SDS100"] as const;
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
export class EmulatorPort implements RadioPort {
  readonly radio: EmulatedRadio;
  private opened = false;
  private carry = "";
  private readableStream: ReadableStream<Uint8Array> | null = null;
  private writableStream: WritableStream<Uint8Array> | null = null;
  private controller: ReadableStreamDefaultController<Uint8Array> | null = null;
  private readonly delay: number;
  private readonly timers: Timers;
  private pending: unknown[] = [];

  constructor(radio: EmulatedRadio, options: { replyDelayMs?: number; timers?: Timers } = {}) {
    this.radio = radio;
    this.delay = options.replyDelayMs ?? 5;
    this.timers = options.timers ?? { setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: (h) => { clearTimeout(h as ReturnType<typeof setTimeout>); } };
  }

  get readable(): ReadableStream<Uint8Array> | null {
    return this.readableStream;
  }

  get writable(): WritableStream<Uint8Array> | null {
    return this.writableStream;
  }

  getInfo(): RadioPortInfo {
    return { usbVendorId: 0x1965, usbProductId: 0x001a };
  }

  open(_options?: RadioPortOpenOptions): Promise<void> {
    if (this.opened) return Promise.reject(new PortError("in-use", "The emulator port is already open."));
    this.opened = true;
    this.radio.wedged = false; // reopening the port clears a wedged link, as reconnecting does
    // PSI's pushed documents go out on this port
    this.radio.push = (text) => {
      this.emit(text + "\r");
    };
    this.readableStream = new ReadableStream<Uint8Array>({
      start: (controller) => {
        this.controller = controller;
      },
    });
    this.writableStream = new WritableStream<Uint8Array>({
      write: (chunk) => {
        this.onWrite(chunk);
      },
    });
    return Promise.resolve();
  }

  /** Pushes bytes to the reader directly (push streams). */
  emit(text: string): void {
    if (!this.opened || !this.controller) return;
    try {
      this.controller.enqueue(Uint8Array.from(text, (c) => c.charCodeAt(0) & 0xff));
    } catch {
      /* closed */
    }
  }

  private onWrite(chunk: Uint8Array): void {
    let text = this.carry;
    for (const b of chunk) text += String.fromCharCode(b);
    const lines = text.split("\r");
    this.carry = lines.pop() ?? "";
    for (const line of lines) {
      const answer = this.radio.reply(line);
      if (answer === null) continue;
      const h = this.timers.setTimeout(() => { this.emit(answer + "\r"); }, this.delay);
      this.pending.push(h);
    }
  }

  close(): Promise<void> {
    if (!this.opened) return Promise.resolve();
    this.opened = false;
    this.radio.push = null;
    this.radio.setPush(0);
    for (const h of this.pending) this.timers.clearTimeout(h);
    this.pending = [];
    try {
      this.controller?.close();
    } catch {
      /* closed */
    }
    this.controller = null;
    this.readableStream = null;
    this.writableStream = null;
    return Promise.resolve();
  }
}

export interface Emulator {
  port: EmulatorPort;
  radio: EmulatedRadio;
  /** The screen kind now (scanning, func, menu, popup, hold, knob, program, quick-key-nav). */
  screen(): ScreenKind;
  onScreen(listener: (kind: ScreenKind) => void): () => void;
  stop(): void;
}

export function createEmulator(options: EmulatorOptions = {}): Emulator {
  // the emulator keeps its own copy: lists, systems and switches edited on the radio never reach the caller's scenario
  const scenario = structuredClone(options.scenario ?? SYNTHETIC_SCENARIO);
  if (options.firmware) scenario.firmware = options.firmware;
  const radioOptions: RadioOptions = {
    scenario,
    menuTree: options.menuTree ?? (sds100Menus as unknown as MenuTree),
    enums: options.enums ?? (enumsJson as unknown as EnumsFile),
  };
  if (options.timing) radioOptions.timing = options.timing;
  if (options.clock) radioOptions.clock = options.clock;
  if (options.timers) radioOptions.timers = options.timers;
  if (options.seed !== undefined) radioOptions.seed = options.seed;
  if (options.callAudio) radioOptions.callAudio = options.callAudio;
  const radio = new EmulatedRadio(radioOptions);
  const portOptions: { replyDelayMs?: number; timers?: Timers } = {};
  if (options.replyDelayMs !== undefined) portOptions.replyDelayMs = options.replyDelayMs;
  if (options.timers) portOptions.timers = options.timers;
  const port = new EmulatorPort(radio, portOptions);
  return {
    port,
    radio,
    screen: () => radio.screenKind(),
    onScreen: (listener) => {
      radio.listeners.add(listener);
      return () => {
        radio.listeners.delete(listener);
      };
    },
    stop: () => {
      radio.stop();
    },
  };
}
