#!/usr/bin/env node
/**
 * Records a session from a real radio: the script of scripts/record-session.ts, run through the library
 * against the device on UNIDEN_API_PORT, with every line sent and every byte answered kept in the same
 * format as the synthetic session, so test/conformance/session.test.ts replays it byte for byte too.
 *
 *   UNIDEN_API_PORT=/dev/cu.usbmodem11101 npx tsx scripts/record-hardware-session.ts
 *
 * The script leaves the radio as it found it: it sets the volume to the value it read, holds a channel
 * and releases it, opens the main menu and leaves it, and ends with a resume. Nothing it sends is on the
 * deny list. The recording carries the names the radio shows (lists, systems, departments, channels):
 * review the file before committing it, as the private deny-list check does before every tag. A serial
 * number cannot be in it: the script never asks for one, and any 14-digit number in a reply that is not
 * a timestamp is replaced by zeros before the file is written.
 *
 * The file goes to fixtures/sessions/<model>-hardware-session.json once the fresh recording has replayed
 * through the library with no departure. A recording whose replay departs (a routine that polled until
 * its deadline, say) goes under local/, where nothing is committed, with the exchange it departed at, so
 * the run can be repeated.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { Connection, RecordingPort, Scanner, SessionPort, classifierFrom, type Session, type SessionMismatch } from "../src/core/index.js";
import { COMMANDS } from "../src/data/index.js";
import { NodeSerialPort } from "../src/node/index.js";
import { DATA, SESSION_META, runSessionScript, sessionText } from "./record-session.js";

const TIMESTAMP = /^20\d\d(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])([01]\d|2[0-3])[0-5]\d[0-5]\d$/;

/** Replaces every 14-digit number that is not a yyyyMMddHHmmss timestamp with zeros. */
export function scrubSerials(session: Session): { session: Session; replaced: number } {
  let replaced = 0;
  const scrub = (text: string): string =>
    text.replace(/\b\d{14}\b/g, (digits) => {
      if (TIMESTAMP.test(digits)) return digits;
      replaced++;
      return "0".repeat(14);
    });
  const exchanges = session.exchanges.map((e) => ({ sent: scrub(e.sent), received: e.received.map(scrub) }));
  return { session: { ...session, exchanges }, replaced };
}

/** Runs the script against the recording and names the first departure, or null when it replays whole. */
export async function departure(session: Session): Promise<SessionMismatch | null> {
  const port = new SessionPort(session);
  const conn = new Connection(port, { timeout: 3000, classifier: classifierFrom(COMMANDS) });
  await conn.open();
  try {
    await runSessionScript(new Scanner(conn, DATA));
  } catch {
    // the port has the departure
  } finally {
    await conn.close();
  }
  const first = port.mismatches[0];
  if (first) return first;
  if (!port.finished) return { at: port.cursor, expected: session.exchanges[port.cursor]?.sent ?? "", got: "(nothing: the script ended early)" };
  return null;
}

export async function recordHardwareSession(device: string): Promise<Session> {
  const port = new RecordingPort(new NodeSerialPort(device));
  const conn = new Connection(port, { timeout: 3000, classifier: classifierFrom(COMMANDS) });
  await conn.open();
  let identity;
  try {
    identity = await runSessionScript(new Scanner(conn, DATA));
  } finally {
    await conn.close();
  }
  const firmware = identity.firmware.replace(/^Version\s+/i, "");
  const date = new Date().toISOString().slice(0, 10);
  return port.session({
    ...SESSION_META,
    source: `hardware: ${identity.model} firmware ${firmware}, recorded ${date} on ${basename(device)} by scripts/record-hardware-session.ts`,
    model: identity.model,
    firmware,
  });
}

if (process.argv[1] && /record-hardware-session\.(ts|js)$/.test(process.argv[1])) {
  const device = process.argv[2] ?? process.env.UNIDEN_API_PORT;
  if (!device) {
    console.error("Name the device: UNIDEN_API_PORT=/dev/cu.usbmodemXXXX npx tsx scripts/record-hardware-session.ts");
    process.exit(2);
  }
  const recorded = await recordHardwareSession(device);
  const { session, replaced } = scrubSerials(recorded);
  if (replaced) console.log(`replaced ${replaced} serial-shaped number(s) with zeros`);
  const name = `${session.model.toLowerCase()}-hardware-session.json`;
  const mismatch = await departure(session);
  const dir = new URL(mismatch ? "../local/" : "../fixtures/sessions/", import.meta.url);
  mkdirSync(fileURLToPath(dir), { recursive: true });
  const file = fileURLToPath(new URL(name, dir));
  writeFileSync(file, sessionText(session));
  if (mismatch) {
    console.error(`recorded ${session.exchanges.length} exchanges, but the replay departed at exchange ${mismatch.at}: expected ${JSON.stringify(mismatch.expected)}, the script sent ${JSON.stringify(mismatch.got)}`);
    console.error(`kept under ${file} (not committed); run it again`);
    process.exit(1);
  }
  console.log(`recorded ${session.exchanges.length} exchanges into ${file}; it replays through the library with no departure`);
  console.log("review the names it carries (lists, systems, departments, channels) before committing it");
}
