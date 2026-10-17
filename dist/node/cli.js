#!/usr/bin/env node
/**
 * The command line: `uniden-api ports`, `uniden-api serve [--port <device>] [--tcp host:port]
 * [--http-port 8000] [--host 127.0.0.1] [--read-only]`, `uniden-api identify <device>`.
 * `emulate`, `record` and `conform` arrive with the emulator.
 */
import { Connection } from "../core/index.js";
import { classifierFrom, Scanner } from "../core/scanner.js";
import { createApi } from "../core/http/api.js";
import { COMMANDS, ENUMS, MODEL_RECORDS, SCAN_RULES, SENTINELS } from "../data/index.js";
import { NodeSerialPort, listPorts } from "./ports/serial.js";
import { TcpPort } from "./ports/tcp.js";
import { createHttpServer } from "./server.js";
import { crawlMenus } from "./crawl.js";
import { readFileSync, writeFileSync } from "node:fs";
/** A scenario file for the emulator (`--scenario path.json`), checked for its version. */
function loadScenario(path) {
    if (!path)
        return undefined;
    const parsed = JSON.parse(readFileSync(path, "utf8"));
    if (parsed.version !== 1 || !Array.isArray(parsed.lists))
        throw new Error(`${path} is not a version 1 scenario`);
    return parsed;
}
const DATA = { commands: COMMANDS, enums: ENUMS, scanRules: SCAN_RULES, sentinels: SENTINELS, models: MODEL_RECORDS };
function flag(args, name) {
    const at = args.indexOf(name);
    return at >= 0 ? args[at + 1] : undefined;
}
function openPort(args) {
    const tcp = flag(args, "--tcp");
    if (tcp) {
        const [host = "127.0.0.1", p = "0"] = tcp.split(":");
        return { port: new TcpPort({ host, port: Number(p) }), where: tcp, transport: "tcp" };
    }
    const device = flag(args, "--port") ?? process.env.UNIDEN_API_PORT;
    if (!device)
        throw new Error("Name the device with --port /dev/cu.usbmodemXXXX (or UNIDEN_API_PORT), or a bridge with --tcp host:port.");
    return { port: new NodeSerialPort(device), where: device, transport: "usb-serial" };
}
async function attach(args) {
    const { port, where, transport } = openPort(args);
    const connection = new Connection(port, { timeout: Number(flag(args, "--timeout") ?? 3000), classifier: classifierFrom(COMMANDS), readOnly: args.includes("--read-only") });
    await connection.open();
    const scanner = new Scanner(connection, DATA);
    const api = createApi(scanner, { transport, port: where });
    return { scanner, api, where };
}
export async function main(argv = process.argv.slice(2)) {
    const [command = "help", ...args] = argv;
    switch (command) {
        case "ports": {
            const ports = await listPorts({ all: args.includes("--all") });
            if (!ports.length) {
                console.log("No Uniden serial ports found (use --all to list every port).");
                return 0;
            }
            for (const p of ports)
                console.log(`${p.path}\t${p.usbVendorId !== undefined ? `vid 0x${p.usbVendorId.toString(16)}` : ""}\t${p.usbProductId !== undefined ? `pid 0x${p.usbProductId.toString(16)}` : ""}\t${p.manufacturer ?? ""}`);
            return 0;
        }
        case "identify": {
            const { scanner, where } = await attach(args.includes("--port") || args.includes("--tcp") ? args : ["--port", ...args]);
            try {
                const id = await scanner.identity();
                console.log(`${where}: ${id.model} ${id.firmware}`);
                return 0;
            }
            finally {
                await scanner.connection.close();
            }
        }
        case "serve": {
            const host = flag(args, "--host") ?? "127.0.0.1";
            const httpPort = Number(flag(args, "--http-port") ?? 8000);
            const apiKey = flag(args, "--api-key") ?? process.env.UNIDEN_API_KEY;
            let current = await attach(args);
            let reopening = 0;
            const api = async () => {
                if (current.scanner.connection.connected)
                    return current.api;
                const now = Date.now();
                if (now - reopening < 2000)
                    return current.api;
                reopening = now;
                try {
                    await current.api.close();
                    current = await attach(args);
                }
                catch {
                    /* the next request tries again */
                }
                return current.api;
            };
            const server = createHttpServer({ host, port: httpPort, api, version: "0.0.0", ...(apiKey ? { apiKey } : {}) });
            await new Promise((resolve) => {
                server.listen(httpPort, host, resolve);
            });
            console.log(`uniden-api: serving ${current.where} at http://${host}:${httpPort} (OpenAPI at /openapi.json${args.includes("--read-only") ? ", read-only" : ""})`);
            await new Promise((resolve) => {
                const stop = () => {
                    server.close(() => {
                        resolve();
                    });
                };
                process.once("SIGINT", stop);
                process.once("SIGTERM", stop);
            });
            await current.api.close();
            await current.scanner.connection.close();
            return 0;
        }
        case "emulate": {
            // The SDS100 emulator on a TCP socket: `uniden-api emulate --tcp-port 5000`, then any client with --tcp 127.0.0.1:5000.
            const { createEmulator } = await import("../emulator/index.js");
            const { serveEmulator } = await import("./emulate.js");
            const scenario = loadScenario(flag(args, "--scenario"));
            const emu = createEmulator(scenario ? { scenario } : {});
            console.log(`scenario: ${scenario ? `${flag(args, "--scenario") ?? ""} (${scenario.lists.length} lists)` : "synthetic"}`);
            const served = await serveEmulator({
                emulator: emu,
                host: flag(args, "--host") ?? "127.0.0.1",
                port: Number(flag(args, "--tcp-port") ?? 5000),
                log: (line) => {
                    console.log(line);
                },
            });
            console.log(`SDS100 emulator listening on ${served.address.host}:${served.address.port} (one client at a time; Ctrl-C stops it)`);
            await new Promise((resolve) => {
                process.once("SIGINT", resolve);
                process.once("SIGTERM", resolve);
            });
            await served.close();
            emu.stop();
            return 0;
        }
        case "crawl": {
            // Read-only menu crawl: against the emulator (--emulator) first, then a radio (--port/--tcp).
            let scanner;
            let stop;
            if (args.includes("--emulator")) {
                const { createEmulator } = await import("../emulator/index.js");
                const scenario = loadScenario(flag(args, "--scenario"));
                const emu = createEmulator({ timing: { gsiLagMs: 0, msiLagMs: 0, listLoadMs: 0 }, replyDelayMs: 1, ...(scenario ? { scenario } : {}) });
                const connection = new Connection(emu.port, { timeout: 3000, classifier: classifierFrom(COMMANDS) });
                await connection.open();
                scanner = new Scanner(connection, DATA, { model: "SDS100" });
                stop = async () => {
                    await connection.close();
                    emu.stop();
                };
            }
            else {
                const attached = await attach(args);
                scanner = attached.scanner;
                stop = () => attached.scanner.connection.close();
            }
            try {
                const { default: tree } = (await import("../data/menus/SDS100-1.23.15.json", { with: { type: "json" } }));
                const report = await crawlMenus(scanner, { tree: tree, log: (line) => {
                        console.log(line);
                    }, deadlineMs: Number(flag(args, "--minutes") ?? 15) * 60_000 });
                const out = flag(args, "--out");
                if (out)
                    writeFileSync(out, JSON.stringify(report, null, 2));
                const diffs = report.levels.filter((l) => l.diff.length);
                console.log(`
crawl: ${report.levels.length} levels read, ${diffs.length} with differences, ${report.unknownEntries.length} entries not in the tree, ${report.problems.length} problems; settings unchanged: ${report.unchanged}${out ? `; report in ${out}` : ""}`);
                for (const l of diffs)
                    for (const d of l.diff)
                        console.log(`  ${l.path.join(" > ") || "(top)"}: ${d}`);
                for (const p of report.problems)
                    console.log(`  problem: ${p}`);
                return report.problems.length ? 1 : 0;
            }
            finally {
                await stop();
            }
        }
        default:
            console.log("usage: uniden-api ports [--all] | identify <device> | serve [--port <device> | --tcp host:port] [--http-port 8000] [--host 127.0.0.1] [--api-key ...] [--read-only] | crawl (--emulator [--scenario file.json] | --port <device>) [--out report.json] [--minutes 15] | emulate [--scenario file.json] [--tcp-port 5000] [--host 127.0.0.1]");
            return command === "help" ? 0 : 2;
    }
}
if (process.argv[1] && /cli\.(js|ts)$/.test(process.argv[1])) {
    main().then((code) => {
        process.exitCode = code;
    }, (e) => {
        console.error(e instanceof Error ? e.message : String(e));
        process.exitCode = 1;
    });
}
//# sourceMappingURL=cli.js.map