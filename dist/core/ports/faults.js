/**
 * Fault injection for any `RadioPort`: bytes dropped from what the radio sends, replies delayed, and
 * bytes the client did not ask for pushed in before or after a reply. Wraps a port (the emulator, a
 * scripted port, a real one) so the connection, the typed commands and the routines are tested under
 * a link that misbehaves the way serial links do. Pure Web Streams, so it runs in the browser, Node
 * and a worker.
 */
import { PortError } from "../errors.js";
const latin1 = (text) => Uint8Array.from(text, (c) => c.charCodeAt(0) & 0xff);
const text = (bytes) => {
    let s = "";
    for (const b of bytes)
        s += String.fromCharCode(b);
    return s;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** A port whose inbound stream is damaged on purpose; writes go through untouched. */
export class FaultyPort {
    inner;
    plan;
    /** How many inbound bytes were dropped since the port opened. */
    dropped = 0;
    /** How many injections were made since the port opened. */
    injected = 0;
    readableStream = null;
    received = 0;
    spent = new Set();
    constructor(inner, plan) {
        this.inner = inner;
        this.plan = plan;
    }
    get readable() {
        return this.readableStream;
    }
    get writable() {
        return this.inner.writable;
    }
    getInfo() {
        return this.inner.getInfo?.() ?? {};
    }
    async open(options) {
        await this.inner.open(options);
        const source = this.inner.readable;
        if (!source)
            throw new PortError("closed", "The wrapped port opened but has no readable stream.");
        this.received = 0;
        this.dropped = 0;
        this.injected = 0;
        this.spent.clear();
        this.readableStream = source.pipeThrough(new TransformStream({
            transform: async (chunk, controller) => {
                const delay = typeof this.plan.delayMs === "function" ? this.plan.delayMs(chunk) : this.plan.delayMs ?? 0;
                if (delay > 0)
                    await sleep(delay);
                const as = text(chunk);
                const matching = (this.plan.inject ?? []).filter((rule) => !this.spent.has(rule) && rule.when.test(as));
                for (const rule of matching)
                    if (rule.once)
                        this.spent.add(rule);
                for (const rule of matching)
                    if ((rule.position ?? "before") === "before")
                        this.push(controller, rule.bytes);
                const kept = this.plan.dropBytes ? this.drop(chunk) : chunk;
                if (kept.length)
                    controller.enqueue(kept);
                for (const rule of matching)
                    if (rule.position === "after")
                        this.push(controller, rule.bytes);
            },
        }));
    }
    push(controller, bytes) {
        controller.enqueue(latin1(bytes));
        this.injected++;
    }
    drop(chunk) {
        const drop = this.plan.dropBytes;
        if (!drop)
            return chunk;
        const kept = [];
        for (const b of chunk) {
            if (drop(this.received++, b))
                this.dropped++;
            else
                kept.push(b);
        }
        return Uint8Array.from(kept);
    }
    async close() {
        this.readableStream = null;
        await this.inner.close();
    }
}
//# sourceMappingURL=faults.js.map