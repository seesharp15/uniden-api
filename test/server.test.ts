import { afterEach, describe, expect, it } from "vitest";
import { Connection, Scanner, ScriptedPort, classifierFrom, createApi, type ScannerData } from "../src/core/index.js";
import { COMMANDS, ENUMS, MODEL_RECORDS, SCAN_RULES, SENTINELS } from "../src/data/index.js";
import { createHttpServer } from "../src/node/index.js";

const data: ScannerData = { commands: COMMANDS, enums: ENUMS, scanRules: SCAN_RULES, sentinels: SENTINELS, models: MODEL_RECORDS };
const cleanup: (() => Promise<void>)[] = [];
afterEach(async () => {
  for (const c of cleanup.splice(0)) await c();
});

async function serve(apiKey?: string) {
  const port = new ScriptedPort({ handler: (line) => (line === "MDL" ? "MDL,SDS100\r" : line === "VER" ? "VER,1\r" : line.startsWith("VOL,") ? "VOL,OK\r" : line === "VOL" ? "VOL,5\r" : "ERR\r") });
  const conn = new Connection(port, { timeout: 300, classifier: classifierFrom(COMMANDS) });
  await conn.open();
  const api = createApi(new Scanner(conn, data, { model: "SDS100" }), { transport: "test" });
  const server = createHttpServer({ api: () => api, version: "9.9.9", heartbeatMs: 50, ...(apiKey ? { apiKey } : {}) });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("no address");
  const base = `http://127.0.0.1:${address.port}`;
  cleanup.push(async () => {
    await new Promise<void>((r) => {
      server.close(() => {
        r();
      });
    });
    await conn.close();
  });
  return { base, port };
}

describe("the Node HTTP server", () => {
  it("serves the table as JSON with the API's statuses", async () => {
    const { base } = await serve();
    const health = (await (await fetch(`${base}/health`)).json()) as Record<string, unknown>;
    expect(health).toMatchObject({ connected: true, transport: "test" });
    const vol = await fetch(`${base}/v1/volume`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ level: 7 }) });
    expect(vol.status).toBe(200);
    expect(await vol.json()).toMatchObject({ command: "VOL", fields: ["OK"] });
    const bad = await fetch(`${base}/v1/volume`, { method: "PUT", body: JSON.stringify({ level: 99 }) });
    expect(bad.status).toBe(422);
    expect(await bad.json()).toMatchObject({ error: "ArgumentError" });
    expect((await fetch(`${base}/nope`)).status).toBe(404);
    const notJson = await fetch(`${base}/v1/volume`, { method: "PUT", body: "{" });
    expect(notJson.status).toBe(400);
    const doc = (await (await fetch(`${base}/openapi.json`)).json()) as { info: { version: string }; paths: Record<string, unknown> };
    expect(doc.info.version).toBe("9.9.9");
    expect(Object.keys(doc.paths).length).toBeGreaterThan(50);
  });

  it("requires the bearer token when one is set", async () => {
    const { base } = await serve("secret");
    expect((await fetch(`${base}/health`)).status).toBe(401);
    expect((await fetch(`${base}/health`, { headers: { authorization: "Bearer wrong" } })).status).toBe(401);
    expect((await fetch(`${base}/health`, { headers: { authorization: "Bearer secret" } })).status).toBe(200);
  });

  it("streams unsolicited frames as server-sent events", async () => {
    const { base, port } = await serve();
    const controller = new AbortController();
    const response = await fetch(`${base}/v1/events`, { signal: controller.signal });
    expect(response.headers.get("content-type")).toContain("text/event-stream");
    const reader = response.body?.getReader();
    if (!reader) throw new Error("no body");
    const decoder = new TextDecoder();
    let text = "";
    const first = await reader.read();
    text += decoder.decode(first.value);
    expect(text).toContain(": connected");
    await port.emit("PSI,<XML>,\r<ScannerInfo Mode=\"Scan Mode\"/>\r");
    for (let i = 0; i < 20 && !text.includes("event: scanner"); i++) {
      const { value, done } = await reader.read();
      if (done) break;
      text += decoder.decode(value);
    }
    expect(text).toContain("event: scanner");
    expect(text).toContain('"command":"PSI"');
    controller.abort();
  });
});
