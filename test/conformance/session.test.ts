/**
 * Conformance, part 3: recorded-session replay. The synthetic session is what the emulator answered
 * while a fixed script ran through the library; the suite proves the committed file is exactly that
 * recording. Every session under fixtures/sessions/ (the synthetic one, and any recorded from a radio
 * by scripts/record-hardware-session.ts) is replayed through a `SessionPort`, which holds every line
 * the library sends to the recording byte for byte. A departure fails at the exchange where it happens.
 */
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { Connection, PortError, Scanner, SessionPort, classifierFrom, type Session } from "../../src/core/index.js";
import { COMMANDS } from "../../src/data/index.js";
import { DATA, SESSION_FILE, recordSession, runSessionScript, sessionText } from "../../scripts/record-session.js";
import { departure, scrubSerials } from "../../scripts/record-hardware-session.js";

const committed = (): Session => JSON.parse(readFileSync(fileURLToPath(SESSION_FILE), "utf8")) as Session;
const SESSIONS = new URL("../../fixtures/sessions/", import.meta.url);
const sessionFiles = readdirSync(fileURLToPath(SESSIONS)).filter((f) => f.endsWith(".json")).sort();
const load = (file: string): Session => JSON.parse(readFileSync(fileURLToPath(new URL(file, SESSIONS)), "utf8")) as Session;

async function replay(session: Session, script: (s: Scanner) => Promise<unknown>): Promise<{ port: SessionPort; error: unknown }> {
  const port = new SessionPort(session);
  const conn = new Connection(port, { timeout: 1000, classifier: classifierFrom(COMMANDS) });
  await conn.open();
  let error: unknown = null;
  try {
    await script(new Scanner(conn, DATA, { model: session.model }));
  } catch (e) {
    error = e;
  } finally {
    await conn.close();
  }
  return { port, error };
}

describe("recorded-session replay", () => {
  it("the synthetic session is exactly what the emulator records today", async () => {
    expect(readFileSync(fileURLToPath(SESSION_FILE), "utf8")).toBe(sessionText(await recordSession()));
  });

  it("every session in fixtures/sessions is one the script produces", () => {
    expect(sessionFiles).toContain("sds100-first-session.json");
    for (const file of sessionFiles) {
      const session = load(file);
      expect(session.version, file).toBe(1);
      expect(session.exchanges.length, file).toBeGreaterThan(20);
      expect(session.exchanges[0]?.sent, file).toBe("MDL");
      expect(session.source, file).toMatch(/^(synthetic|hardware): /);
    }
  });

  it.each(sessionFiles)("the library replays %s byte for byte: every line it sends is the recorded one, in order, and nothing is left", async (file) => {
    const { port, error } = await replay(load(file), runSessionScript);
    expect(error).toBeNull();
    expect(port.mismatches).toEqual([]);
    expect(port.finished).toBe(true);
  }, 30_000);

  it("a departure from the recording is refused at the exchange where it happens", async () => {
    const session = committed();
    const recorded = Number(session.exchanges[3]?.sent.split(",")[1]); // the script sets the volume it read
    const other = recorded === 0 ? 1 : recorded - 1;
    const { port, error } = await replay(session, async (s) => {
      await s.identity();
      await s.level("VOL");
      await s.setLevel("VOL", other);
      await s.level("VOL");
    });
    expect(error).toBeInstanceOf(PortError);
    expect(port.mismatches).toEqual([{ at: 3, expected: `VOL,${recorded}`, got: `VOL,${other}` }]);
    expect(port.finished).toBe(false);
  });

  it("the hardware recorder keeps a recording only when it replays, and never a serial-shaped number", async () => {
    expect(await departure(committed())).toBeNull();
    const cut: Session = { ...committed(), exchanges: committed().exchanges.slice(0, 5) };
    expect(await departure(cut)).toMatchObject({ at: 5, expected: "(end of the recording)" });
    const { session, replaced } = scrubSerials({
      ...committed(),
      exchanges: [
        { sent: "ESN", received: [`ESN,${"7".repeat(14)},113,1\r`] }, // a serial-shaped number, not a serial
        { sent: "AUF,I", received: ["AUF,I,20261001120000,1\r"] },
      ],
    });
    expect(replaced).toBe(1);
    expect(session.exchanges[0]?.received).toEqual(["ESN,00000000000000,113,1\r"]);
    expect(session.exchanges[1]?.received).toEqual(["AUF,I,20261001120000,1\r"]);
  });

  it("sending past the end of the recording is a departure too", async () => {
    const session: Session = { ...committed(), exchanges: committed().exchanges.slice(0, 2) };
    const { port, error } = await replay(session, async (s) => {
      await s.identity();
      await s.level("VOL");
    });
    expect(error).toBeInstanceOf(PortError);
    expect(port.mismatches[0]).toMatchObject({ at: 2, got: "VOL" });
  });
});
