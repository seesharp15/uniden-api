/**
 * The conformance suite's harness: the package's own device layer (Connection, Scanner, routines) on
 * the SDS100 emulator, with the emulator's lags off unless a test turns them on. Every connection is
 * closed and every emulator stopped after each test.
 */
import { afterEach } from "vitest";
import { Connection, Scanner, classifierFrom, type ConnectionOptions, type Frame, type ScannerData } from "../../src/core/index.js";
import { COMMANDS, ENUMS, MODEL_RECORDS, SCAN_RULES, SENTINELS } from "../../src/data/index.js";
import { createEmulator, type Emulator, type EmulatorOptions } from "../../src/emulator/index.js";

export const DATA: ScannerData = { commands: COMMANDS, enums: ENUMS, scanRules: SCAN_RULES, sentinels: SENTINELS, models: MODEL_RECORDS };

const open: { conn: Connection; emu: Emulator }[] = [];
afterEach(async () => {
  for (const o of open.splice(0)) {
    await o.conn.close();
    o.emu.stop();
  }
});

export interface Ctx {
  emu: Emulator;
  conn: Connection;
  s: Scanner;
}

/** An emulator with its lags off and a connection on it, through the data package's classifier. */
export async function connect(options: EmulatorOptions = {}, connection: Partial<ConnectionOptions> = {}): Promise<Ctx> {
  const emu = createEmulator({ timing: { gsiLagMs: 0, msiLagMs: 0, listLoadMs: 0 }, replyDelayMs: 0, ...options });
  const conn = new Connection(emu.port, { timeout: 1000, classifier: classifierFrom(COMMANDS), ...connection });
  await conn.open();
  open.push({ conn, emu });
  return { emu, conn, s: new Scanner(conn, DATA, { model: "SDS100" }) };
}

/** A frame as the wire carried it: `NAME,field,field`. */
export const wire = (frame: Frame | null): string => (frame ? [frame.command, ...frame.fields].join(",") : "(no reply)");
