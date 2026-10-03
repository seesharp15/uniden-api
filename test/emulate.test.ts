import { afterEach, describe, expect, it } from "vitest";
import { Connection, Scanner, classifierFrom, type ScannerData } from "../src/core/index.js";
import { COMMANDS, ENUMS, MODEL_RECORDS, SCAN_RULES, SENTINELS } from "../src/data/index.js";
import { createEmulator } from "../src/emulator/index.js";
import { TcpPort, serveEmulator } from "../src/node/index.js";

const data: ScannerData = { commands: COMMANDS, enums: ENUMS, scanRules: SCAN_RULES, sentinels: SENTINELS, models: MODEL_RECORDS };
const cleanups: (() => Promise<void> | void)[] = [];
afterEach(async () => {
  for (const c of cleanups.splice(0).reverse()) await c();
});

describe("the emulator over TCP", () => {
  it("answers a TcpPort client through the whole stack, and refuses a second client", async () => {
    const emu = createEmulator({ timing: { gsiLagMs: 0, msiLagMs: 0 }, replyDelayMs: 0 });
    cleanups.push(() => {
      emu.stop();
    });
    const served = await serveEmulator({ emulator: emu, port: 0 });
    cleanups.push(() => served.close());
    const conn = new Connection(new TcpPort({ host: served.address.host, port: served.address.port }), { timeout: 2000, classifier: classifierFrom(COMMANDS) });
    await conn.open();
    cleanups.push(() => conn.close());
    const s = new Scanner(conn, data, { model: "SDS100" });
    expect(await s.identity()).toEqual({ model: "SDS100", firmware: "Version 1.23.15" });
    expect((await s.state()).scanning).toBe(true);
    await s.openMenu("TOP");
    expect((await s.menu())?.attributes.Value).toBe("Set Scan Selection");
    await s.menuBack({ exitMenu: true });

    const second = new Connection(new TcpPort({ host: served.address.host, port: served.address.port }), { timeout: 500, classifier: classifierFrom(COMMANDS) });
    let refused = false;
    try {
      await second.open();
      await second.request("MDL");
    } catch {
      refused = true;
    } finally {
      await second.close();
    }
    expect(refused).toBe(true);
    expect(await s.level("VOL")).toBe(5); // the first client still owns the radio
  });
});
