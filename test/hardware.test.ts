/**
 * Hardware checks: opt-in, behind UNIDEN_API_PORT naming the serial device (or a TCP bridge as
 * tcp://host:port). They read, they never raise the volume or the key beep, every change is
 * undone and read back, and they stop at the first difference from the starting state.
 *
 *   UNIDEN_API_PORT=/dev/cu.usbmodem11101 npx vitest run test/hardware.test.ts
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Connection, Scanner, classifierFrom, type RadioPort, type ScannerData } from "../src/core/index.js";
import { COMMANDS, ENUMS, MODEL_RECORDS, SCAN_RULES, SENTINELS } from "../src/data/index.js";
import { NodeSerialPort, TcpPort } from "../src/node/index.js";

const device = process.env.UNIDEN_API_PORT;
const data: ScannerData = { commands: COMMANDS, enums: ENUMS, scanRules: SCAN_RULES, sentinels: SENTINELS, models: MODEL_RECORDS };

describe.skipIf(!device)("on the radio", () => {
  let conn: Connection;
  let s: Scanner;
  let startVolume: number;
  let startSquelch: number;

  beforeAll(async () => {
    const tcp = /^tcp:\/\/([^:]+):(\d+)$/.exec(device ?? "");
    const port: RadioPort = tcp ? new TcpPort({ host: tcp[1] as string, port: Number(tcp[2]) }) : new NodeSerialPort(device as string);
    conn = new Connection(port, { timeout: 3000, classifier: classifierFrom(COMMANDS) });
    await conn.open();
    s = new Scanner(conn, data);
    startVolume = await s.level("VOL");
    startSquelch = await s.level("SQL");
  });

  afterAll(async () => {
    // Every change is undone; the starting levels are read back before the port closes.
    expect(await s.level("VOL")).toBe(startVolume);
    expect(await s.level("SQL")).toBe(startSquelch);
    await conn.close();
  });

  it("identifies itself with a model the data package knows", async () => {
    const id = await s.identity();
    expect(id.model).toMatch(/^(SDS100|SDS150|SDS150GBT|SDS200|BCD436HP|BCD536HP)$/);
    expect(id.firmware).toMatch(/\d+\.\d+\.\d+/);
    console.log(`radio: ${id.model} ${id.firmware}`);
  });

  it("reads the levels within the model's documented range", async () => {
    const [vmin, vmax] = await s.levelRange("VOL");
    expect(startVolume).toBeGreaterThanOrEqual(vmin);
    expect(startVolume).toBeLessThanOrEqual(vmax);
    const [smin, smax] = await s.levelRange("SQL");
    expect(startSquelch).toBeGreaterThanOrEqual(smin);
    expect(startSquelch).toBeLessThanOrEqual(smax);
  });

  it("folds GSI into a known state and parses STS with the radio's glyph bytes", async () => {
    const state = await s.state();
    expect(state.state).not.toBe("unknown");
    const display = await s.display();
    expect(display.lines.length).toBeGreaterThanOrEqual(5);
    expect(conn.frameErrors).toBe(0);
    console.log(`state: ${state.state} (${state.mode ?? ""} / ${state.screen ?? ""}), ${display.lines.length} display lines`);
  });

  it("lists the favorites lists, every page joined", async () => {
    const lists = await s.listItems("FL");
    expect(lists[lists.length - 1]?.tag).toBe("Footer");
    expect(lists[lists.length - 1]?.attributes.EOT).not.toBe("0");
  });

  it("MSI outside a menu answers TypeError", async () => {
    const before = await s.state();
    if (before.in_menu) return;
    const level = await s.menu();
    expect(level?.attributes.MenuType).toBe("TypeError");
  });

  it("opens the main menu and leaves it, restoring the starting state", async () => {
    const before = await s.state();
    if (!before.scanning) return;
    await s.openMenu("TOP");
    // MSI can still describe the previous level right after a key: wait until it reports a menu.
    const level = await s.confirm((menu) => menu?.attributes.MenuType === "TypeSelect", { timeout: 3000, interval: 300, read: () => s.menu() });
    expect(level.observed?.attributes.MenuType).toBe("TypeSelect");
    await s.menuBack({ exitMenu: true });
    const after = await s.confirm((st) => st.scanning, { timeout: 4000 });
    expect(after.confirmed).toBe(true);
  });

  it("sets the volume one step down and back, reading each step back", async () => {
    if (startVolume === 0) return;
    await s.setLevel("VOL", startVolume - 1);
    expect(await s.level("VOL")).toBe(startVolume - 1);
    await s.setLevel("VOL", startVolume);
    expect(await s.level("VOL")).toBe(startVolume);
  });
});
