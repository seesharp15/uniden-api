/**
 * Conformance, part 3: recorded-session replay. The committed session is what the emulator answered
 * while a fixed script ran through the library; the suite proves the committed file is exactly that
 * recording, replays it through a `SessionPort`, and holds every line the library sends to the
 * recording byte for byte. A departure fails at the exchange where it happens.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { Connection, PortError, Scanner, SessionPort, classifierFrom, type Session } from "../../src/core/index.js";
import { COMMANDS } from "../../src/data/index.js";
import { DATA, SESSION_FILE, recordSession, runSessionScript, sessionText } from "../../scripts/record-session.js";

const committed = (): Session => JSON.parse(readFileSync(fileURLToPath(SESSION_FILE), "utf8")) as Session;

async function replay(session: Session, script: (s: Scanner) => Promise<void>): Promise<{ port: SessionPort; error: unknown }> {
  const port = new SessionPort(session);
  const conn = new Connection(port, { timeout: 1000, classifier: classifierFrom(COMMANDS) });
  await conn.open();
  let error: unknown = null;
  try {
    await script(new Scanner(conn, DATA, { model: "SDS100" }));
  } catch (e) {
    error = e;
  } finally {
    await conn.close();
  }
  return { port, error };
}

describe("recorded-session replay", () => {
  it("the committed session is exactly what the emulator records today", async () => {
    expect(readFileSync(fileURLToPath(SESSION_FILE), "utf8")).toBe(sessionText(await recordSession()));
  });

  it("the library replays it byte for byte: every line it sends is the recorded one, in order, and nothing is left", async () => {
    const session = committed();
    expect(session.version).toBe(1);
    expect(session.exchanges.length).toBeGreaterThan(20);
    const { port, error } = await replay(session, runSessionScript);
    expect(error).toBeNull();
    expect(port.mismatches).toEqual([]);
    expect(port.finished).toBe(true);
  });

  it("a departure from the recording is refused at the exchange where it happens", async () => {
    const session = committed();
    const { port, error } = await replay(session, async (s) => {
      await s.identity();
      await s.level("VOL");
      await s.setLevel("VOL", 7); // the recording has VOL,6
      await s.level("VOL");
    });
    expect(error).toBeInstanceOf(PortError);
    expect(port.mismatches).toEqual([{ at: 3, expected: "VOL,6", got: "VOL,7" }]);
    expect(port.finished).toBe(false);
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
