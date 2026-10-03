#!/usr/bin/env node
/**
 * The command line: `uniden-api ports`, `uniden-api serve [--port <device>] [--tcp host:port]
 * [--http-port 8000] [--host 127.0.0.1] [--read-only]`, `uniden-api identify <device>`.
 * `emulate`, `record` and `conform` arrive with the emulator.
 */
import { Connection, type RadioPort } from "../core/index.js";
import { classifierFrom, Scanner } from "../core/scanner.js";
import { createApi, type Api } from "../core/http/api.js";
import { COMMANDS, ENUMS, MODEL_RECORDS, SCAN_RULES, SENTINELS } from "../data/index.js";
import { NodeSerialPort, listPorts } from "./ports/serial.js";
import { TcpPort } from "./ports/tcp.js";
import { createHttpServer } from "./server.js";

const DATA = { commands: COMMANDS, enums: ENUMS, scanRules: SCAN_RULES, sentinels: SENTINELS, models: MODEL_RECORDS };

function flag(args: string[], name: string): string | undefined {
  const at = args.indexOf(name);
  return at >= 0 ? args[at + 1] : undefined;
}

function openPort(args: string[]): { port: RadioPort; where: string; transport: string } {
  const tcp = flag(args, "--tcp");
  if (tcp) {
    const [host = "127.0.0.1", p = "0"] = tcp.split(":");
    return { port: new TcpPort({ host, port: Number(p) }), where: tcp, transport: "tcp" };
  }
  const device = flag(args, "--port") ?? process.env.UNIDEN_API_PORT;
  if (!device) throw new Error("Name the device with --port /dev/cu.usbmodemXXXX (or UNIDEN_API_PORT), or a bridge with --tcp host:port.");
  return { port: new NodeSerialPort(device), where: device, transport: "usb-serial" };
}

async function attach(args: string[]): Promise<{ scanner: Scanner; api: Api; where: string }> {
  const { port, where, transport } = openPort(args);
  const connection = new Connection(port, { timeout: Number(flag(args, "--timeout") ?? 3000), classifier: classifierFrom(COMMANDS), readOnly: args.includes("--read-only") });
  await connection.open();
  const scanner = new Scanner(connection, DATA);
  const api = createApi(scanner, { transport, port: where });
  return { scanner, api, where };
}

export async function main(argv: string[] = process.argv.slice(2)): Promise<number> {
  const [command = "help", ...args] = argv;
  switch (command) {
    case "ports": {
      const ports = await listPorts({ all: args.includes("--all") });
      if (!ports.length) {
        console.log("No Uniden serial ports found (use --all to list every port).");
        return 0;
      }
      for (const p of ports) console.log(`${p.path}\t${p.usbVendorId !== undefined ? `vid 0x${p.usbVendorId.toString(16)}` : ""}\t${p.usbProductId !== undefined ? `pid 0x${p.usbProductId.toString(16)}` : ""}\t${p.manufacturer ?? ""}`);
      return 0;
    }
    case "identify": {
      const { scanner, where } = await attach(args.includes("--port") || args.includes("--tcp") ? args : ["--port", ...args]);
      try {
        const id = await scanner.identity();
        console.log(`${where}: ${id.model} ${id.firmware}`);
        return 0;
      } finally {
        await scanner.connection.close();
      }
    }
    case "serve": {
      const host = flag(args, "--host") ?? "127.0.0.1";
      const httpPort = Number(flag(args, "--http-port") ?? 8000);
      const apiKey = flag(args, "--api-key") ?? process.env.UNIDEN_API_KEY;
      let current = await attach(args);
      let reopening = 0;
      const api = async (): Promise<Api> => {
        if (current.scanner.connection.connected) return current.api;
        const now = Date.now();
        if (now - reopening < 2000) return current.api;
        reopening = now;
        try {
          await current.api.close();
          current = await attach(args);
        } catch {
          /* the next request tries again */
        }
        return current.api;
      };
      const server = createHttpServer({ host, port: httpPort, api, version: "0.0.0", ...(apiKey ? { apiKey } : {}) });
      await new Promise<void>((resolve) => {
        server.listen(httpPort, host, resolve);
      });
      console.log(`uniden-api: serving ${current.where} at http://${host}:${httpPort} (OpenAPI at /openapi.json${args.includes("--read-only") ? ", read-only" : ""})`);
      await new Promise<void>((resolve) => {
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
    default:
      console.log("usage: uniden-api ports [--all] | identify <device> | serve [--port <device> | --tcp host:port] [--http-port 8000] [--host 127.0.0.1] [--api-key ...] [--read-only]");
      return command === "help" ? 0 : 2;
  }
}

if (process.argv[1] && /cli\.(js|ts)$/.test(process.argv[1])) {
  main().then(
    (code) => {
      process.exitCode = code;
    },
    (e: unknown) => {
      console.error(e instanceof Error ? e.message : String(e));
      process.exitCode = 1;
    },
  );
}
