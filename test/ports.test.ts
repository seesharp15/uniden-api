import { createServer, type Server, type Socket } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { Connection, PortError, Scanner, classifierFrom, type ScannerData } from "../src/core/index.js";
import { COMMANDS, ENUMS, MODEL_RECORDS, SCAN_RULES, SENTINELS } from "../src/data/index.js";
import { TcpPort, listPorts, type SerialPortModule } from "../src/node/index.js";
import { answersHealth, detectLocalService, openFailure, portWasGranted, rememberPortGranted, requestPort, serialSupport } from "../src/web/index.js";

const data: ScannerData = { commands: COMMANDS, enums: ENUMS, scanRules: SCAN_RULES, sentinels: SENTINELS, models: MODEL_RECORDS };

describe("TcpPort", () => {
  let server: Server | null = null;
  afterEach(async () => {
    await new Promise<void>((r) => {
      if (server) {
        server.close(() => {
          r();
        });
      } else r();
    });
    server = null;
  });

  it("carries the protocol over a transparent bridge", async () => {
    const seen: string[] = [];
    server = createServer((socket: Socket) => {
      let carry = "";
      socket.on("data", (chunk) => {
        carry += chunk.toString("latin1");
        const lines = carry.split("\r");
        carry = lines.pop() ?? "";
        for (const line of lines) {
          seen.push(line);
          socket.write(line === "MDL" ? "MDL,SDS100\r" : "ERR\r", "latin1");
        }
      });
    });
    await new Promise<void>((r) => server?.listen(0, "127.0.0.1", r));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("no address");
    const port = new TcpPort({ host: "127.0.0.1", port: address.port });
    const conn = new Connection(port, { timeout: 1000, classifier: classifierFrom(COMMANDS) });
    await conn.open();
    const s = new Scanner(conn, data);
    expect(await s.model()).toBe("SDS100");
    expect(seen).toEqual(["MDL"]);
    await conn.close();
  });

  it("reports a refused connection as a PortError", async () => {
    const port = new TcpPort({ host: "127.0.0.1", port: 1, connectTimeoutMs: 1000 });
    await expect(port.open()).rejects.toBeInstanceOf(PortError);
  });
});

describe("listPorts", () => {
  it("lists Uniden ports first and parses the hex ids", async () => {
    const module: SerialPortModule = {
      SerialPort: (() => {
        throw new Error("not opened in this test");
      }) as unknown as SerialPortModule["SerialPort"],
      list: () =>
        Promise.resolve([
          { path: "/dev/cu.other", vendorId: "0403", productId: "6001", manufacturer: "FTDI" },
          { path: "/dev/cu.usbmodem11101", vendorId: "1965", productId: "001a", manufacturer: "UNIDEN AMERICA CORP." },
        ]),
    };
    const uniden = await listPorts({ module });
    expect(uniden.map((p) => p.path)).toEqual(["/dev/cu.usbmodem11101"]);
    expect(uniden[0]).toMatchObject({ usbVendorId: 0x1965, usbProductId: 0x1a });
    const all = await listPorts({ module, all: true });
    expect(all.map((p) => p.path)).toEqual(["/dev/cu.usbmodem11101", "/dev/cu.other"]);
  });
});

describe("web helpers", () => {
  // Node defines globalThis.navigator with a getter only, so the fakes go in through defineProperty.
  const original = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const g = globalThis as unknown as { isSecureContext?: boolean; navigator?: unknown; localStorage?: unknown; location?: unknown };
  const setNavigator = (value: unknown) => {
    Object.defineProperty(globalThis, "navigator", { value, configurable: true, writable: true });
  };
  afterEach(() => {
    delete g.isSecureContext;
    delete g.localStorage;
    delete g.location;
    if (original) Object.defineProperty(globalThis, "navigator", original);
    else delete g.navigator;
  });

  it("serialSupport does not trust the bare presence of navigator.serial", () => {
    g.isSecureContext = false;
    expect(serialSupport()).toMatchObject({ supported: false, reason: "insecure" });
    g.isSecureContext = true;
    setNavigator({ serial: {} });
    expect(serialSupport()).toMatchObject({ supported: false, reason: "unsupported" });
    setNavigator({ serial: { requestPort: () => Promise.resolve({}), getPorts: () => Promise.resolve([]) } });
    expect(serialSupport()).toEqual({ supported: true });
  });

  it("requestPort filters to Uniden's vendor id and remembers the grant", async () => {
    const store = new Map<string, string>();
    g.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) };
    g.isSecureContext = true;
    let filters: unknown;
    const fake = { open: () => Promise.resolve(), close: () => Promise.resolve(), readable: null, writable: null };
    setNavigator({
      serial: {
        requestPort: (o: { filters?: unknown }) => {
          filters = o.filters;
          return Promise.resolve(fake);
        },
        getPorts: () => Promise.resolve([fake]),
      },
    });
    expect(portWasGranted()).toBe(false);
    expect(await requestPort()).toBe(fake);
    expect(filters).toEqual([{ usbVendorId: 0x1965 }]);
    expect(portWasGranted()).toBe(true);
    rememberPortGranted({ storageKey: "other" });
    expect(store.get("other")).toBe("1");
  });

  it("classifies open failures with messages fit for a user", () => {
    expect(openFailure({ name: "NotFoundError" })).toMatchObject({ kind: "denied", userMessage: "No scanner was selected." });
    expect(openFailure({ name: "NetworkError", message: "Failed to open serial port." }).kind).toBe("in-use");
    expect(openFailure({ name: "SecurityError" }).kind).toBe("denied");
    expect(openFailure(new Error("The device has been lost.")).kind).toBe("unplugged");
    expect(openFailure(new Error("odd")).userMessage).toBe("odd");
  });

  it("finds a local service only when the page's server names one and it answers health", async () => {
    const fetcher = ((url: string) => {
      if (url === "/live/local-service.json") return Promise.resolve(new Response(JSON.stringify({ port: 8001 }), { status: 200 }));
      if (url === "http://127.0.0.1:8001/health") return Promise.resolve(new Response(JSON.stringify({ connected: true }), { status: 200 }));
      return Promise.resolve(new Response("", { status: 404 }));
    }) as unknown as typeof fetch;
    expect(await detectLocalService({ fetcher, location: { hostname: "localhost", origin: "http://localhost:5173" } })).toBe("http://127.0.0.1:8001");
    expect(await detectLocalService({ fetcher, location: { hostname: "example.com", origin: "https://example.com" } })).toBeNull();
    expect(await detectLocalService({ fetcher, location: { hostname: "127.0.0.1", origin: "http://127.0.0.1:8001" } })).toBeNull();
    const none = (() => Promise.resolve(new Response("<html>", { status: 200 }))) as unknown as typeof fetch;
    expect(await answersHealth("http://127.0.0.1:9/health", none)).toBe(false);
    expect(await detectLocalService({ fetcher: none, location: { hostname: "localhost", origin: "http://localhost:5173" } })).toBeNull();
  });
});
