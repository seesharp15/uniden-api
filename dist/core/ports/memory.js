/**
 * In-memory ports for tests and for the emulator: a pair of `RadioPort`s wired back to back,
 * and a scripted port that answers each written line through a handler. Pure Web Streams, so
 * they run in the browser, Node and a worker.
 */
import { PortError } from "../errors.js";
function pipe() {
    const { readable, writable } = new TransformStream();
    return { readable, writable };
}
export class MemoryPort {
    name;
    inbound = null;
    outbound = null;
    peer = null;
    opened = false;
    info;
    constructor(name = "memory", info) {
        this.name = name;
        this.info = info;
    }
    /** Wires two ports so that what one writes the other reads. */
    static pair(nameA = "a", nameB = "b") {
        const a = new MemoryPort(nameA);
        const b = new MemoryPort(nameB);
        const ab = pipe();
        const ba = pipe();
        a.outbound = ab;
        b.inbound = ab;
        b.outbound = ba;
        a.inbound = ba;
        a.peer = b;
        b.peer = a;
        return [a, b];
    }
    get readable() {
        return this.opened ? this.inbound?.readable ?? null : null;
    }
    get writable() {
        return this.opened ? this.outbound?.writable ?? null : null;
    }
    getInfo() {
        return this.info ?? {};
    }
    open(_options) {
        if (this.opened)
            return Promise.reject(new PortError("in-use", `${this.name} is already open`));
        if (!this.inbound || !this.outbound)
            return Promise.reject(new PortError("io", `${this.name} is not wired to a peer`));
        this.opened = true;
        return Promise.resolve();
    }
    async close() {
        if (!this.opened)
            return;
        this.opened = false;
        // Closing our writable ends the peer's readable, as a device going away would.
        try {
            await this.outbound?.writable.close();
        }
        catch {
            /* already closed or locked by a writer that was released */
        }
        this.peer?.peerClosed();
    }
    peerClosed() {
        // Nothing to do: the peer's writable close ends our readable.
    }
}
export class ScriptedPort {
    opened = false;
    out = new TransformStream();
    writer;
    sink;
    carry = "";
    chain = Promise.resolve();
    written = [];
    options;
    constructor(options) {
        this.options = options;
        this.sink = this.out.writable.getWriter();
        this.writer = new WritableStream({
            write: (chunk) => {
                this.onWrite(chunk);
            },
        });
    }
    get readable() {
        return this.opened ? this.out.readable : null;
    }
    get writable() {
        return this.opened ? this.writer : null;
    }
    open(_options) {
        if (this.opened)
            return Promise.reject(new PortError("in-use", "the scripted port is already open"));
        this.opened = true;
        return Promise.resolve();
    }
    async close() {
        if (!this.opened)
            return;
        this.opened = false;
        try {
            await this.sink.close();
        }
        catch {
            /* already closed */
        }
    }
    /** Pushes unsolicited bytes to the reader, as a push stream or a late reply would. */
    async emit(data) {
        const bytes = typeof data === "string" ? latin1(data) : data;
        await this.sink.write(bytes);
    }
    /** The write completes at once, as a serial port's does; replies follow asynchronously, in order. */
    onWrite(chunk) {
        let text = this.carry;
        for (const b of chunk)
            text += String.fromCharCode(b);
        const lines = text.split("\r");
        this.carry = lines.pop() ?? "";
        for (const line of lines) {
            this.written.push(line);
            this.chain = this.chain.then(() => this.answer(line)).catch(() => undefined);
        }
    }
    async answer(line) {
        const reply = await this.options.handler(line);
        if (reply === undefined)
            return;
        const bytes = typeof reply === "string" ? latin1(reply) : reply;
        if (this.options.delayMs)
            await new Promise((r) => setTimeout(r, this.options.delayMs));
        if (this.opened)
            await this.sink.write(bytes);
    }
}
function latin1(text) {
    const out = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++)
        out[i] = text.charCodeAt(i) & 0xff;
    return out;
}
//# sourceMappingURL=memory.js.map