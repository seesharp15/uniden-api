import { afterEach, describe, expect, it } from "vitest";
import { APIError, Connection, Scanner, ScriptedPort, classifierFrom, createApi, openApiDocument, type ScannerData } from "../src/core/index.js";
import { COMMANDS, ENUMS, MODEL_RECORDS, SCAN_RULES, SENTINELS } from "../src/data/index.js";

const data: ScannerData = { commands: COMMANDS, enums: ENUMS, scanRules: SCAN_RULES, sentinels: SENTINELS, models: MODEL_RECORDS };
const open: Connection[] = [];
afterEach(async () => {
  for (const c of open.splice(0)) await c.close();
});

function radio() {
  let menuOpen = false;
  const lists = [
    { index: "0", name: "Alpha", value: "On" },
    { index: "1", name: "Beta", value: "Off" },
  ];
  return (line: string): string | undefined => {
    const [name = "", ...f] = line.split(",");
    switch (name) {
      case "MDL":
        return "MDL,SDS100\r";
      case "VER":
        return "VER,Version 1.23.15\r";
      case "VOL":
        return f.length ? "VOL,OK\r" : "VOL,5\r";
      case "GSI":
        return menuOpen
          ? 'GSI,<XML>,\r<ScannerInfo Mode="Menu tree" V_Screen="menu_selection"><Property F="Off"/></ScannerInfo>\r'
          : 'GSI,<XML>,\r<ScannerInfo Mode="Scan Mode" V_Screen="conventional_scan"><MonitorList Name="Demo" Index="1" DB_Counter="3"/><System Name="Sys" Index="10" Hold="Off"/><Property F="Off" Rssi="-999"/></ScannerInfo>\r';
      case "STS":
        return "STS,01100,a,,b,,c,,d,,e,,0,1,0,0,,,0,OFF,3\r";
      case "MNU":
        menuOpen = true;
        return "MNU,OK\r";
      case "MSB":
        menuOpen = false;
        return "MSB,OK\r";
      case "MSI":
        return menuOpen
          ? `MSI,<XML>,\r<MSI MenuType="TypeSelect" Name="Select Lists to Monitor">${lists.map((l) => `<MenuItem Name="${l.name}" Index="${l.index}" Value="${l.value}"/>`).join("")}<Footer No="1" EOT="1"/></MSI>\r`
          : 'MSI,<XML>,\r<MSI MenuType="TypeError"><Footer No="1" EOT="1"/></MSI>\r';
      case "MSV": {
        const l = lists.find((x) => x.index === f[1]);
        if (l) l.value = l.value === "On" ? "Off" : "On";
        return "MSV,OK\r";
      }
      case "AST":
        return undefined;
      case "KAL":
        return undefined;
      case "PRG":
        return "PRG,OK\r";
      case "URC":
        return f[0] === "1" ? "URC,ERR,0002\r" : "URC,0\r";
      default:
        return `${name},OK\r`;
    }
  };
}

async function setup() {
  const port = new ScriptedPort({ handler: radio() });
  const conn = new Connection(port, { timeout: 300, classifier: classifierFrom(COMMANDS) });
  await conn.open();
  open.push(conn);
  const scanner = new Scanner(conn, data, { model: "SDS100" });
  const api = createApi(scanner, { transport: "test", port: "memory" });
  return { port, conn, scanner, api };
}

const call = async (api: ReturnType<typeof createApi>, method: "GET" | "PUT" | "POST" | "DELETE", path: string, body?: unknown) => (await api.call(method, path, body)) as Record<string, unknown>;

describe("the HTTP handler table", () => {
  it("serves health, identity, status and display with the shapes RadioFreq reads", async () => {
    const { api } = await setup();
    expect(await call(api, "GET", "/health")).toMatchObject({ connected: true, transport: "test", port: "memory", demo: false });
    expect(await call(api, "GET", "/v1/identity")).toEqual({ model: "SDS100", firmware: "Version 1.23.15" });
    expect(await call(api, "GET", "/health")).toMatchObject({ model: "SDS100", firmware: "Version 1.23.15" });
    const status = await call(api, "GET", "/v1/status");
    expect(status).toMatchObject({ mode: "Scan Mode", database_counter: 3, frame_errors: 0, last_frame_error: null });
    expect((status.scanner_state as { scanning: boolean }).scanning).toBe(true);
    expect((status.response as { command: string }).command).toBe("GSI");
    const display = await call(api, "GET", "/v1/display?waterfall=false");
    expect((display.lines as unknown[]).length).toBe(5);
    expect(await call(api, "GET", "/v1/volume")).toEqual({ level: 5 });
    expect(await call(api, "PUT", "/v1/volume", { level: 6 })).toMatchObject({ command: "VOL", fields: ["OK"], is_error: false });
  });

  it("maps errors to statuses", async () => {
    const { api } = await setup();
    await expect(api.call("GET", "/nope")).rejects.toMatchObject({ status: 404 });
    await expect(api.call("DELETE", "/v1/volume")).rejects.toMatchObject({ status: 405 });
    await expect(api.call("PUT", "/v1/volume", { level: 99 })).rejects.toMatchObject({ status: 422, body: { error: "ArgumentError" } });
    await expect(api.call("PUT", "/v1/volume", {})).rejects.toMatchObject({ status: 422 });
    await expect(api.call("PUT", "/v1/recording", { enabled: true })).rejects.toMatchObject({ status: 409, body: { error: "CommandRefused", code: "0002" } });
    await expect(api.call("POST", "/v1/command", { command: "PRG" })).rejects.toMatchObject({ status: 422 });
    expect(await call(api, "POST", "/v1/command", { command: "PRG", allow_denied: true })).toMatchObject({ fields: ["OK"] });
    // a raw line goes as written, its reply matched by the first field, a comma or a tab ending it
    expect(await call(api, "POST", "/v1/command", { command: "MDL", line: "MDL" })).toMatchObject({ command: "MDL" });
    const tab = await api.call("POST", "/v1/command", { command: "RMT", line: "RMT\tEPG\t481", timeout: 1 }).catch((x: unknown) => x);
    expect((tab as APIError).status).not.toBe(504);
    const e = await api.call("POST", "/v1/command", { command: "AST", parameters: ["CURRENT_ACTIVITY", "1"], timeout: 0.05 }).catch((x: unknown) => x);
    expect(e).toBeInstanceOf(APIError);
    expect((e as APIError).status).toBe(504);
  });

  it("runs a monitor-list toggle as a job and reports it", async () => {
    const { api } = await setup();
    const lists = (await api.call("GET", "/v1/monitor-lists")) as { name: string; enabled: boolean }[];
    expect(lists.map((l) => l.enabled)).toEqual([true, false]);
    const job = await call(api, "PUT", "/v1/monitor-lists/1", { enabled: true, timeout: 2, reconcile: 0 });
    expect(job).toMatchObject({ index: "1", name: "Beta", wanted: true, status: "running" });
    const same = await call(api, "PUT", "/v1/monitor-lists/1", { enabled: true });
    expect(same.id).toBe(job.id);
    await expect(api.call("PUT", "/v1/monitor-lists/1", { enabled: false })).rejects.toMatchObject({ status: 409, body: { error: "ToggleInFlight" } });
    for (let i = 0; i < 40; i++) {
      const j = await call(api, "GET", `/v1/monitor-lists/jobs/${job.id as string}`);
      if (j.status !== "running") break;
      await new Promise((r) => setTimeout(r, 50));
    }
    const done = await call(api, "GET", `/v1/monitor-lists/jobs/${job.id as string}`);
    expect(done).toMatchObject({ status: "done", enabled: true, confirmed: true });
    expect(((await api.call("GET", "/v1/monitor-lists/jobs")) as unknown[]).length).toBe(1);
    const noop = await call(api, "PUT", "/v1/monitor-lists/1", { enabled: true });
    expect(noop).toMatchObject({ status: "done", changed: false });
    await expect(api.call("PUT", "/v1/monitor-lists/9", { enabled: true })).rejects.toMatchObject({ status: 422 });
  });

  it("records an analysis from its first frame and lists it once closed", async () => {
    const { api, port } = await setup();
    expect(await call(api, "POST", "/v1/analysis/start", { mode: "CURRENT_ACTIVITY", parameters: [12] })).toEqual({ sent: true, acknowledged: false });
    await port.emit('AST,<XML>,\r<AST><CurrentActivity LCN="1" Freq="851.0125MHz"/></AST>\r');
    await new Promise((r) => setTimeout(r, 20));
    const state = await call(api, "GET", "/v1/analysis/state");
    expect(state).toMatchObject({ mode: "CURRENT_ACTIVITY", running: true, frames: 1, kept: true, cadence_ms: 200 });
    expect(await call(api, "GET", "/v1/analysis/recording")).toMatchObject({ recording: true, mode: "CURRENT_ACTIVITY" });
    expect(await api.call("GET", "/v1/analysis/sessions")).toEqual([]);
    await call(api, "POST", "/v1/analysis/leave");
    const sessions = (await api.call("GET", "/v1/analysis/sessions")) as { id: string; frames: number; closed: boolean }[];
    expect(sessions).toHaveLength(1);
    expect(sessions[0]).toMatchObject({ frames: 1, closed: true });
    const one = await call(api, "GET", `/v1/analysis/sessions/${sessions[0]?.id ?? ""}`);
    expect((one.stream as unknown[]).length).toBe(1);
    expect(await call(api, "DELETE", `/v1/analysis/sessions/${sessions[0]?.id ?? ""}`)).toEqual({ sent: true, acknowledged: true });
    await expect(api.call("GET", "/v1/analysis/sessions/nope")).rejects.toMatchObject({ status: 404 });
  });

  it("resumes scanning out of a menu and keeps the raw frames flowing to listeners", async () => {
    const { api, port } = await setup();
    const seen: string[] = [];
    const off = api.onFrame((f) => seen.push(f.command));
    await call(api, "POST", "/v1/menu/open", { menu: "TOP" });
    const resumed = await call(api, "POST", "/v1/scan/resume", { timeout: 2 });
    expect(resumed).toMatchObject({ confirmed: true, steps: ["exit the menu"] });
    await port.emit("PSI,<XML>,\r<ScannerInfo Mode=\"Scan Mode\"/>\r");
    await new Promise((r) => setTimeout(r, 20));
    expect(seen).toEqual(["PSI"]);
    off();
  });

  it("generates an OpenAPI document from the table", async () => {
    const { api } = await setup();
    const doc = openApiDocument(api.routes, { version: "0.1.0" }) as { openapi: string; paths: Record<string, Record<string, { "x-effect": string; requestBody?: unknown }>> };
    expect(doc.openapi).toBe("3.1.0");
    expect(Object.keys(doc.paths).length).toBeGreaterThan(50);
    expect(doc.paths["/v1/monitor-lists/{index}"]?.put?.["x-effect"]).toBe("setting");
    expect(doc.paths["/v1/volume"]?.put?.requestBody).toBeDefined();
    expect(doc.paths["/health"]?.get?.["x-effect"]).toBe("read-only");
  });
});
