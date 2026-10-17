#!/usr/bin/env node
/**
 * Records a session: every line the library sends and every byte the emulator answers while a fixed
 * script of typed calls and routines runs, so the suite can replay it and hold the library's command
 * sequence to it byte for byte (test/conformance/session.test.ts). The emulator runs on a frozen clock
 * and frozen timers, so the recording is the same on every machine.
 *
 *   npx tsx scripts/record-session.ts        # rewrites fixtures/sessions/sds100-first-session.json
 *
 * Nothing here comes from a radio: the scenario is the shipped synthetic one. The same script recorded
 * from a radio is scripts/record-hardware-session.ts.
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Connection, RecordingPort, Scanner, applyHold, classifierFrom, monitorLists, resumeScan, type Identity, type ScannerData, type Session } from "../src/core/index.js";
import { COMMANDS, ENUMS, MODEL_RECORDS, SCAN_RULES, SENTINELS } from "../src/data/index.js";
import { createEmulator, type Timers } from "../src/emulator/index.js";

export const SESSION_FILE = new URL("../fixtures/sessions/sds100-first-session.json", import.meta.url);
export const SESSION_META = {
  description: "A first session with an SDS100: identify, read and set the volume, take a snapshot, hold and release a channel, list the favorites lists, open and leave the main menu, read the quick keys, the service types and the recording switch, read the monitor menu, and resume scanning.",
  source: "synthetic: the SDS100 emulator on the shipped scenario, seed 1, a frozen clock and frozen timers, driven by scripts/record-session.ts",
  model: "SDS100",
  firmware: "1.23.15",
};
export const DATA: ScannerData = { commands: COMMANDS, enums: ENUMS, scanRules: SCAN_RULES, sentinels: SENTINELS, models: MODEL_RECORDS };
/** 2026-10-01 12:00:00 UTC. */
export const FIXED_CLOCK = 1_790_856_000_000;

/** Timers where a zero delay runs on the next microtask and any longer delay never fires. */
export function frozenTimers(): Timers {
  return {
    setTimeout: (fn, ms) => {
      const handle = { cancelled: false };
      if (ms <= 0) {
        queueMicrotask(() => {
          if (!handle.cancelled) fn();
        });
      }
      return handle;
    },
    clearTimeout: (handle) => {
      if (handle && typeof handle === "object") (handle as { cancelled: boolean }).cancelled = true;
    },
  };
}

/**
 * The script: typed calls and routines only, nothing whose reply depends on the clock or the time zone.
 * It is also what scripts/record-hardware-session.ts runs against a radio, so it changes nothing there:
 * the volume is set to the value it read, and every hold and menu is released.
 */
export async function runSessionScript(s: Scanner): Promise<Identity> {
  const identity = await s.identity();
  const volume = await s.level("VOL");
  await s.setLevel("VOL", volume);
  await s.level("VOL");
  await s.snapshotNow();
  await applyHold(s, "channel", true);
  await applyHold(s, "channel", false);
  await s.listItems("FL");
  await s.openMenu("TOP");
  await s.menu();
  await s.menuBack({ exitMenu: true });
  await s.getQuickKeys();
  await s.getServices();
  await s.isRecording();
  await monitorLists(s);
  await resumeScan(s);
  return identity;
}

/** Runs the script on the emulator and returns what went over the wire. */
export async function recordSession(): Promise<Session> {
  const emu = createEmulator({ clock: () => FIXED_CLOCK, timers: frozenTimers(), seed: 1, replyDelayMs: 0, timing: { gsiLagMs: 0, msiLagMs: 0, listLoadMs: 0 } });
  const port = new RecordingPort(emu.port);
  const conn = new Connection(port, { timeout: 2000, classifier: classifierFrom(COMMANDS) });
  await conn.open();
  try {
    await runSessionScript(new Scanner(conn, DATA, { model: "SDS100" }));
  } finally {
    await conn.close();
    emu.stop();
  }
  return port.session(SESSION_META);
}

export const sessionText = (session: Session): string => JSON.stringify(session, null, 2) + "\n";

if (process.argv[1] && /record-session\.(ts|js)$/.test(process.argv[1])) {
  const session = await recordSession();
  writeFileSync(fileURLToPath(SESSION_FILE), sessionText(session));
  console.log(`recorded ${session.exchanges.length} exchanges into ${fileURLToPath(SESSION_FILE)}`);
}
