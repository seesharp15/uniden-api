/**
 * Recorded sessions: every line a client sent and every byte the radio answered, in order, so a run
 * can be replayed without the radio and the client's command sequence checked byte for byte against
 * the recording. `RecordingPort` captures a session from any port; `SessionPort` replays one and
 * refuses the first line that differs from the recording.
 *
 * A session is line-based: each exchange is one command line (without its carriage return) and the
 * chunks the radio sent back, as Latin-1 text. Raw file transfers (FTX's bytes) are not sessions.
 */
import { PortError } from "../errors.js";
const latin1 = (text) => Uint8Array.from(text, (c) => c.charCodeAt(0) & 0xff);
const text = (bytes) => {
    let s = "";
    for (const b of bytes)
        s += String.fromCharCode(b);
    return s;
};
/**
 * Replays a session. Each line written must equal the next recorded line byte for byte; the recorded
 * reply then follows. A line that differs, or one past the end of the recording, fails the write with
 * a `PortError` that names the exchange, so the connection closes at the first departure.
 */
export class SessionPort {
    session;
    mismatches = [];
    /** The next exchange expected. */
    cursor = 0;
    opened = false;
    carry = "";
    out = new TransformStream();
    sink;
    writer;
    chain = Promise.resolve();
    constructor(session) {
        this.session = session;
        this.sink = this.out.writable.getWriter();
        this.writer = new WritableStream({
            write: (chunk) => {
                this.onWrite(chunk);
            },
        });
    }
    /** Whether every recorded exchange has been replayed. */
    get finished() {
        return this.cursor === this.session.exchanges.length;
    }
    get readable() {
        return this.opened ? this.out.readable : null;
    }
    get writable() {
        return this.opened ? this.writer : null;
    }
    getInfo() {
        return { usbVendorId: 0x1965 };
    }
    open(_options) {
        if (this.opened)
            return Promise.reject(new PortError("in-use", "The session port is already open."));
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
    onWrite(chunk) {
        let pending = this.carry + text(chunk);
        const lines = pending.split("\r");
        this.carry = lines.pop() ?? "";
        pending = "";
        for (const line of lines) {
            const expected = this.session.exchanges[this.cursor];
            if (!expected) {
                this.mismatches.push({ at: this.cursor, expected: "(end of the recording)", got: line });
                throw new PortError("io", `session replay: the client sent ${JSON.stringify(line)} after the recording's ${this.cursor} exchanges`);
            }
            if (line !== expected.sent) {
                this.mismatches.push({ at: this.cursor, expected: expected.sent, got: line });
                throw new PortError("io", `session replay: exchange ${this.cursor} expected ${JSON.stringify(expected.sent)}, the client sent ${JSON.stringify(line)}`);
            }
            this.cursor++;
            for (const reply of expected.received) {
                this.chain = this.chain.then(async () => {
                    if (this.opened)
                        await this.sink.write(latin1(reply));
                });
            }
        }
    }
}
/** Wraps a port and records every line written and every chunk read into a session. */
export class RecordingPort {
    inner;
    exchanges = [];
    readableStream = null;
    writableStream = null;
    carry = "";
    constructor(inner) {
        this.inner = inner;
    }
    get readable() {
        return this.readableStream;
    }
    get writable() {
        return this.writableStream;
    }
    getInfo() {
        return this.inner.getInfo?.() ?? {};
    }
    async open(options) {
        await this.inner.open(options);
        const source = this.inner.readable;
        const sink = this.inner.writable;
        if (!source || !sink)
            throw new PortError("closed", "The wrapped port opened but has no streams.");
        const writer = sink.getWriter();
        this.readableStream = source.pipeThrough(new TransformStream({
            transform: (chunk, controller) => {
                const last = this.exchanges[this.exchanges.length - 1];
                if (last)
                    last.received.push(text(chunk));
                else
                    this.exchanges.push({ sent: "", received: [text(chunk)] });
                controller.enqueue(chunk);
            },
        }));
        this.writableStream = new WritableStream({
            write: async (chunk) => {
                const lines = (this.carry + text(chunk)).split("\r");
                this.carry = lines.pop() ?? "";
                for (const line of lines)
                    this.exchanges.push({ sent: line, received: [] });
                await writer.write(chunk);
            },
            close: async () => {
                await writer.close();
            },
            abort: async (reason) => {
                await writer.abort(reason);
            },
        });
    }
    /** The session recorded so far. */
    session(meta) {
        return { version: 1, ...meta, exchanges: this.exchanges.map((e) => ({ sent: e.sent, received: [...e.received] })) };
    }
    async close() {
        this.readableStream = null;
        this.writableStream = null;
        await this.inner.close();
    }
}
//# sourceMappingURL=session.js.map