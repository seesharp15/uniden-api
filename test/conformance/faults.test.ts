/**
 * Conformance, part 2: the device layer under a link that misbehaves. `FaultyPort` wraps the emulator's
 * port and drops bytes, delays replies or pushes bytes the client never asked for, on top of the
 * emulator's own knobs (the lags, the 256-byte buffer, a mode changed behind the client's back). The
 * rules under test are the connection's: fail closed on a timeout, never retry, keep the link through
 * an unreadable frame, hand unsolicited frames to listeners.
 */
import { afterEach, describe, expect, it } from "vitest";
import { ArgumentError, CommandRefused, CommandTimeout, Connection, FaultyPort, FrameError, Scanner, classifierFrom, resumeScan, type FaultPlan, type Frame } from "../../src/core/index.js";
import { COMMANDS } from "../../src/data/index.js";
import { createEmulator, type Emulator } from "../../src/emulator/index.js";
import { DATA, connect, wire } from "./support.js";

const open: { conn: Connection; emu: Emulator }[] = [];
afterEach(async () => {
  for (const o of open.splice(0)) {
    await o.conn.close();
    o.emu.stop();
  }
});

/** The emulator behind a faulty port. */
async function faulty(plan: FaultPlan, timeout = 300) {
  const emu = createEmulator({ timing: { gsiLagMs: 0, msiLagMs: 0, listLoadMs: 0 }, replyDelayMs: 0 });
  const port = new FaultyPort(emu.port, plan);
  const conn = new Connection(port, { timeout, classifier: classifierFrom(COMMANDS) });
  await conn.open();
  open.push({ conn, emu });
  return { emu, port, conn, s: new Scanner(conn, DATA, { model: "SDS100" }) };
}
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

describe("dropped bytes", () => {
  it("a reply that loses its terminator times out, the connection fails closed, and nothing is retried", async () => {
    let seen = 0;
    const { emu, port, conn } = await faulty({ dropBytes: (_i, b) => b === 0x0d && ++seen === 1 });
    const error = await conn.request("VOL").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(CommandTimeout);
    expect((error as CommandTimeout).outcome).toBe("unknown");
    expect((error as CommandTimeout).connectionClosed).toBe(true);
    expect(conn.connected).toBe(false);
    expect(port.dropped).toBe(1);
    // one VOL reached the radio: the library did not send it again
    expect(emu.radio.log.filter((l) => l === "VOL")).toHaveLength(1);
  });

  it("a byte lost inside an XML reply fails that request alone; the link stays and the next reply is read", async () => {
    // the S of the closing </ScannerInfo> tag: the document still ends where the decoder expects, and the
    // parser then finds a mismatched end tag (a byte lost from the declaration would hide the end instead)
    const probe = createEmulator({ timing: { gsiLagMs: 0, msiLagMs: 0, listLoadMs: 0 } });
    const doc = `${probe.radio.reply("GSI") ?? ""}\r`;
    probe.stop();
    const at = doc.indexOf("</ScannerInfo>") + 2;
    expect(at).toBeGreaterThan(2);
    const { conn, s } = await faulty({ dropBytes: (i, b) => i === at && b === 0x53 });
    const error = await s.snapshotNow().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(FrameError);
    expect(conn.frameErrors).toBe(1);
    expect(conn.connected).toBe(true);
    expect((await s.identity()).model).toBe("SDS100");
  });
});

describe("slow replies", () => {
  it("a reply slower than the timeout closes the connection by default", async () => {
    const { conn } = await faulty({ delayMs: 200 }, 80);
    const error = await conn.request("MDL").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(CommandTimeout);
    expect((error as CommandTimeout).connectionClosed).toBe(true);
    expect(conn.connected).toBe(false);
  });

  it("with onTimeout abandon the link stays, the late reply is discarded, and the next request is answered", async () => {
    const { conn } = await faulty({ delayMs: 150 }, 80);
    const stray: Frame[] = [];
    conn.addFrameListener((f) => {
      stray.push(f);
    });
    const error = await conn.request("MDL", [], { onTimeout: "abandon" }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(CommandTimeout);
    expect((error as CommandTimeout).connectionClosed).toBe(false);
    expect(conn.connected).toBe(true);
    await sleep(250);
    expect(conn.abandonedReplies).toBe(1);
    expect(stray.map((f) => f.command)).toEqual(["MDL"]);
    expect(wire(await conn.request("VER", [], { timeout: 1000 }))).toBe("VER,Version 1.23.15");
  });

  it("a reply within the timeout, only late, is still the request's", async () => {
    const { conn } = await faulty({ delayMs: 40 }, 500);
    expect(wire(await conn.request("MDL"))).toBe("MDL,SDS100");
  });
});

describe("unexpected replies", () => {
  it("a frame for another command before the reply goes to the listeners; the request still gets its own", async () => {
    const { conn, port } = await faulty({ inject: [{ when: /^VOL,/, bytes: "MDL,SDS100\r", once: true }] });
    const stray: Frame[] = [];
    conn.addFrameListener((f) => {
      stray.push(f);
    });
    expect(wire(await conn.request("VOL"))).toBe("VOL,5");
    expect(stray.map(wire)).toEqual(["MDL,SDS100"]);
    expect(port.injected).toBe(1);
  });

  it("an unsolicited ScannerInfo document goes to the listeners as a document, and is not a reading nobody asked for", async () => {
    const probe = createEmulator({ timing: { gsiLagMs: 0, msiLagMs: 0, listLoadMs: 0 } });
    const doc = `${probe.radio.reply("GSI") ?? ""}\r`;
    probe.stop();
    const { conn, s } = await faulty({ inject: [{ when: /^VOL,/, bytes: doc, position: "after", once: true }] });
    const stray: Frame[] = [];
    conn.addFrameListener((f) => {
      stray.push(f);
    });
    expect(wire(await conn.request("VOL"))).toBe("VOL,5");
    await sleep(20);
    expect(stray.map((f) => f.xml?.tag)).toEqual(["ScannerInfo"]);
    // a push counts as the current reading only once the client armed one (PSI): this one was never asked for
    expect(s.pushedSnapshot()).toBeNull();
    expect(wire(await conn.request("MDL"))).toBe("MDL,SDS100");
  });

  it("a bare ERR that arrives first is taken as the reply, because the protocol gives no way to tell", async () => {
    const { conn } = await faulty({ inject: [{ when: /^VOL,/, bytes: "ERR\r", once: true }] });
    const error = await conn.request("VOL").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(CommandRefused);
    expect(conn.connected).toBe(true);
    // the real VOL,5 then arrives with nothing waiting and goes to the listeners, not to the next request
    await sleep(20);
    expect(wire(await conn.request("MDL"))).toBe("MDL,SDS100");
  });
});

describe("the emulator's own knobs", () => {
  it("a mode changed behind the client's back answers NG until the routine brings the radio back", async () => {
    const { emu, s } = await connect();
    expect(emu.radio.reply("MNU,TOP,")).toBe("MNU,OK");
    const error = await s.getQuickKeys().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(CommandRefused);
    expect((error as CommandRefused).reply).toBe("NG");
    const back = await resumeScan(s);
    expect(back.confirmed).toBe(true);
    expect((await s.getQuickKeys()).length).toBe(100);
  });

  it("the 256-byte buffer: the library refuses 257 before the wire; a raw write wedges the emulator until the port reopens", async () => {
    const { emu, conn } = await connect();
    await expect(conn.requestLine("VOL," + "x".repeat(252))).rejects.toBeInstanceOf(ArgumentError);
    expect(emu.radio.reply("VOL," + "x".repeat(252))).toBeNull();
    expect(emu.radio.wedged).toBe(true);
    expect(emu.radio.reply("MDL")).toBeNull();
    await conn.close();
    await emu.port.open();
    expect(emu.radio.wedged).toBe(false);
    await emu.port.close();
  });

  it("GSI lag: a hold is confirmed by reading the state back, not by the OK", async () => {
    const { s } = await connect({ timing: { gsiLagMs: 120, msiLagMs: 0, listLoadMs: 0 } });
    await s.snapshotNow(); // the lag reports the screen as it was at the last read
    const result = await s.hold({ kind: "SYS", index: "0", parent: "" });
    expect(wire(result)).toBe("HLD,OK");
    const confirmed = await s.confirm((state) => state.holds.system === true, { timeout: 1000, interval: 30 });
    expect(confirmed.confirmed).toBe(true);
    expect(confirmed.waited).toBeGreaterThanOrEqual(100);
  });
});
