/**
 * The emulator on a TCP socket, so that any client of the library (or any other program that
 * speaks the protocol over TCP) can talk to a radio that does not exist. One client at a time
 * owns the radio, as one process owns a serial port; a second connection is refused.
 */
import { createServer } from "node:net";
export async function serveEmulator(options) {
    const { emulator } = options;
    const log = options.log ?? (() => undefined);
    let owner = null;
    const server = createServer((socket) => {
        if (owner) {
            log(`refused ${socket.remoteAddress ?? "?"}: the radio is in use`);
            socket.destroy();
            return;
        }
        owner = socket;
        log(`connected ${socket.remoteAddress ?? "?"}`);
        // Filled once the port is open; the socket's handlers see them through this object.
        const io = { reader: null, writer: null };
        void (async () => {
            await emulator.port.open();
            const readable = emulator.port.readable;
            const writable = emulator.port.writable;
            if (!readable || !writable)
                return;
            io.reader = readable.getReader();
            io.writer = writable.getWriter();
            for (;;) {
                const { value, done } = await io.reader.read();
                if (done)
                    break;
                if (!socket.destroyed)
                    socket.write(value);
            }
        })();
        socket.on("data", (chunk) => {
            void io.writer?.write(new Uint8Array(chunk));
        });
        const release = () => {
            if (owner !== socket)
                return;
            owner = null;
            log("disconnected");
            void (async () => {
                try {
                    await io.reader?.cancel();
                }
                catch {
                    /* closing */
                }
                await emulator.port.close();
            })();
        };
        socket.on("close", release);
        socket.on("error", release);
    });
    await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(options.port ?? 0, options.host ?? "127.0.0.1", () => {
            server.off("error", reject);
            resolve();
        });
    });
    const a = server.address();
    return {
        address: { host: a.address, port: a.port },
        server,
        close: () => new Promise((resolve) => {
            owner?.destroy();
            server.close(() => {
                resolve();
            });
        }),
    };
}
//# sourceMappingURL=emulate.js.map