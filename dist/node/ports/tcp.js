/**
 * A TCP adapter: a transparent serial bridge (a `socat` or `ser2net` endpoint, or the emulator
 * served over TCP) as a `RadioPort`. Bytes pass through unchanged in both directions.
 */
import { connect } from "node:net";
import { Readable, Writable } from "node:stream";
import { PortError } from "../../core/errors.js";
export class TcpPort {
    options;
    socket = null;
    readableStream = null;
    writableStream = null;
    constructor(options) {
        this.options = options;
    }
    get readable() {
        return this.readableStream;
    }
    get writable() {
        return this.writableStream;
    }
    async open(_options = {}) {
        if (this.socket)
            throw new PortError("in-use", "This TCP port is already open.");
        const { host, port } = this.options;
        const socket = await new Promise((resolve, reject) => {
            const s = connect({ host, port });
            const timer = setTimeout(() => {
                s.destroy();
                reject(new PortError("io", `Connecting to ${host}:${port} timed out.`));
            }, this.options.connectTimeoutMs ?? 5000);
            s.once("connect", () => {
                clearTimeout(timer);
                resolve(s);
            });
            s.once("error", (e) => {
                clearTimeout(timer);
                reject(new PortError(e.message.includes("ECONNREFUSED") ? "unplugged" : "io", `Connecting to ${host}:${port} failed: ${e.message}`, { cause: e }));
            });
        });
        socket.setNoDelay(true);
        socket.on("error", () => {
            /* surfaced through the streams ending */
        });
        this.socket = socket;
        this.readableStream = Readable.toWeb(socket);
        this.writableStream = Writable.toWeb(socket);
    }
    async close() {
        const socket = this.socket;
        this.socket = null;
        this.readableStream = null;
        this.writableStream = null;
        if (!socket)
            return;
        await new Promise((resolve) => {
            socket.once("close", () => {
                resolve();
            });
            socket.destroy();
        });
    }
}
//# sourceMappingURL=tcp.js.map