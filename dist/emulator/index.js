import enumsJson from "../data/enums.json" with { type: "json" };
import sds100Menus from "../data/menus/SDS100-1.23.15.json" with { type: "json" };
import { PortError } from "../core/errors.js";
import { EmulatedRadio } from "./radio.js";
import { SYNTHETIC_SCENARIO } from "./scenario.js";
export { SYNTHETIC_SCENARIO } from "./scenario.js";
export { DEFAULT_TIMING, EmulatedRadio } from "./radio.js";
export { MenuEngine } from "./menu.js";
export { recordScenario } from "./record.js";
export { AUF_BLOCK, MAX_RECORDINGS, SAMPLE_RATE, recordingFile, silence } from "./audio.js";
export * as render from "./render.js";
export const EMULATOR_MODELS = ["SDS100"];
/** The port the emulator answers on: a RadioPort whose writes are command lines and whose reads are replies. */
export class EmulatorPort {
    radio;
    opened = false;
    carry = "";
    readableStream = null;
    writableStream = null;
    controller = null;
    delay;
    timers;
    pending = [];
    constructor(radio, options = {}) {
        this.radio = radio;
        this.delay = options.replyDelayMs ?? 5;
        this.timers = options.timers ?? { setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: (h) => { clearTimeout(h); } };
    }
    get readable() {
        return this.readableStream;
    }
    get writable() {
        return this.writableStream;
    }
    getInfo() {
        return { usbVendorId: 0x1965, usbProductId: 0x001a };
    }
    open(_options) {
        if (this.opened)
            return Promise.reject(new PortError("in-use", "The emulator port is already open."));
        this.opened = true;
        this.radio.wedged = false; // reopening the port clears a wedged link, as reconnecting does
        // PSI's pushed documents go out on this port
        this.radio.push = (text) => {
            this.emit(text + "\r");
        };
        this.readableStream = new ReadableStream({
            start: (controller) => {
                this.controller = controller;
            },
        });
        this.writableStream = new WritableStream({
            write: (chunk) => {
                this.onWrite(chunk);
            },
        });
        return Promise.resolve();
    }
    /** Pushes bytes to the reader directly (push streams). */
    emit(text) {
        if (!this.opened || !this.controller)
            return;
        try {
            this.controller.enqueue(Uint8Array.from(text, (c) => c.charCodeAt(0) & 0xff));
        }
        catch {
            /* closed */
        }
    }
    onWrite(chunk) {
        let text = this.carry;
        for (const b of chunk)
            text += String.fromCharCode(b);
        const lines = text.split("\r");
        this.carry = lines.pop() ?? "";
        for (const line of lines) {
            const answer = this.radio.reply(line);
            if (answer === null)
                continue;
            const h = this.timers.setTimeout(() => { this.emit(answer + "\r"); }, this.delay);
            this.pending.push(h);
        }
    }
    close() {
        if (!this.opened)
            return Promise.resolve();
        this.opened = false;
        this.radio.push = null;
        this.radio.setPush(0);
        for (const h of this.pending)
            this.timers.clearTimeout(h);
        this.pending = [];
        try {
            this.controller?.close();
        }
        catch {
            /* closed */
        }
        this.controller = null;
        this.readableStream = null;
        this.writableStream = null;
        return Promise.resolve();
    }
}
export function createEmulator(options = {}) {
    // the emulator keeps its own copy: lists, systems and switches edited on the radio never reach the caller's scenario
    const scenario = structuredClone(options.scenario ?? SYNTHETIC_SCENARIO);
    if (options.firmware)
        scenario.firmware = options.firmware;
    const radioOptions = {
        scenario,
        menuTree: options.menuTree ?? sds100Menus,
        enums: options.enums ?? enumsJson,
    };
    if (options.timing)
        radioOptions.timing = options.timing;
    if (options.clock)
        radioOptions.clock = options.clock;
    if (options.timers)
        radioOptions.timers = options.timers;
    if (options.seed !== undefined)
        radioOptions.seed = options.seed;
    if (options.callAudio)
        radioOptions.callAudio = options.callAudio;
    const radio = new EmulatedRadio(radioOptions);
    const portOptions = {};
    if (options.replyDelayMs !== undefined)
        portOptions.replyDelayMs = options.replyDelayMs;
    if (options.timers)
        portOptions.timers = options.timers;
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
//# sourceMappingURL=index.js.map