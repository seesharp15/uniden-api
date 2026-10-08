import { afterEach, describe, expect, it } from "vitest";
import { Connection, Scanner, classifierFrom, peekRecording, pullRecording, setAudioFeed, skipRecording, type ScannerData } from "../src/core/index.js";
import { COMMANDS, ENUMS, MODEL_RECORDS, SCAN_RULES, SENTINELS } from "../src/data/index.js";
import { SAMPLE_RATE, createEmulator, type Timers } from "../src/emulator/index.js";
import { aufReply } from "../src/emulator/audio.js";

const data: ScannerData = { commands: COMMANDS, enums: ENUMS, scanRules: SCAN_RULES, sentinels: SENTINELS, models: MODEL_RECORDS };

/** Fake time: a clock and timers that advance only when told. */
function fakeTime() {
  let now = new Date(2026, 9, 8, 14, 30, 0).getTime();
  const queue: { at: number; fn: () => void; id: number }[] = [];
  let next = 1;
  const timers: Timers = {
    setTimeout: (fn, ms) => {
      const id = next++;
      queue.push({ at: now + ms, fn, id });
      return id;
    },
    clearTimeout: (h) => {
      const at = queue.findIndex((q) => q.id === h);
      if (at >= 0) queue.splice(at, 1);
    },
  };
  const advance = (ms: number) => {
    const until = now + ms;
    for (;;) {
      queue.sort((a, b) => a.at - b.at);
      const first = queue[0];
      if (!first || first.at > until) break;
      queue.shift();
      now = first.at;
      first.fn();
    }
    now = until;
  };
  return { clock: () => now, timers, advance };
}

/** One AUF line as a controller sends it, checksum and all. */
const auf = (...fields: string[]) => aufReply(...fields);
/** A reply's fields after AUF, without the checksum. */
const fieldsOf = (reply: string | null) => (reply ?? "").split("\t").slice(1, -1);

/** What a recording's WAV says: its LIST INFO names and its audio. */
function readWav(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const text = (from: number, length: number) => String.fromCharCode(...bytes.subarray(from, from + length));
  const names: Record<string, string> = {};
  let rate = 0;
  let audio: Uint8Array = new Uint8Array();
  const chunks: string[] = [];
  for (let at = 12; at + 8 <= bytes.length; ) {
    const id = text(at, 4);
    const size = view.getUint32(at + 4, true);
    chunks.push(id);
    if (id === "fmt ") rate = view.getUint32(at + 12, true);
    if (id === "LIST")
      for (let sub = at + 12; sub < at + 8 + size; ) {
        const length = view.getUint32(sub + 4, true);
        names[text(sub, 4)] = text(sub + 8, length).replace(/\0+$/, "");
        sub += 8 + length + (length & 1);
      }
    if (id === "data") audio = bytes.subarray(at + 8, at + 8 + size);
    at += 8 + size + (size & 1);
  }
  return { riff: text(0, 4) + text(8, 4), chunks, rate, names, audio };
}

const open: Connection[] = [];
afterEach(async () => {
  for (const c of open.splice(0)) await c.close();
});

describe("the emulated radio's recordings and audio feed", () => {
  it("records each call while the feed is on and hands it over block by block, as the SDS100 does", () => {
    const t = fakeTime();
    // 1.5 seconds of audio: the call lasts that long
    const voice = new Uint8Array(1.5 * SAMPLE_RATE * 2).map((_, i) => i % 200);
    const emu = createEmulator({ clock: t.clock, timers: t.timers, timing: { gsiLagMs: 0, msiLagMs: 0 }, callAudio: () => voice });
    const r = emu.radio;
    // nothing is recorded while the feed is off
    t.advance(20_000);
    expect(r.feed.waiting).toHaveLength(0);
    expect(fieldsOf(r.reply(auf("STS")))).toEqual(["STS", "OFF"]);
    expect(fieldsOf(r.reply(auf("STS", "ON")))).toEqual(["STS", "OK"]);
    expect(fieldsOf(r.reply(auf("INFO")))).toEqual(["INFO", "", "", ""]);
    t.advance(20_000);
    expect(r.feed.waiting.length).toBeGreaterThan(0);

    const [, name, size, date] = fieldsOf(r.reply(auf("INFO")));
    expect(name).toMatch(/^2026-10-08_14-3\d-\d\d\.wav$/);
    expect(date).toMatch(/^10\/08\/2026 14:3\d:\d\d$/);
    // a second INFO while one is offered is refused, as on the radio
    expect(fieldsOf(r.reply(auf("INFO")))).toEqual(["INFO", "NG"]);
    expect(r.reply(auf("INFO", "ACK"))).toBeNull();
    const blocks: string[] = [];
    let reply = fieldsOf(r.reply(auf("DATA")));
    while (reply[1] !== "EOT") {
      expect(reply[0]).toBe("DATA");
      expect(reply[1]).toBe(String(blocks.length + 1));
      blocks.push(reply[2] ?? "");
      // a NAK sends the same block again
      if (blocks.length === 2) expect(fieldsOf(r.reply(auf("DATA", "NAK", "2")))[1]).toBe("2");
      reply = fieldsOf(r.reply(auf("DATA", "ACK")));
    }
    expect(blocks[0]).toHaveLength(4096);
    const before = r.feed.waiting.length;
    // the DATA ACK after EOT has no reply, and the file is gone from the radio
    expect(r.reply(auf("DATA", "ACK"))).toBeNull();
    expect(r.feed.waiting).toHaveLength(before - 1);

    const hex = blocks.join("");
    const file = Uint8Array.from({ length: hex.length / 2 }, (_, i) => parseInt(hex.slice(i * 2, i * 2 + 2), 16));
    expect(file.length).toBe(Number(size));
    const wav = readWav(file);
    expect(wav.riff).toBe("RIFFWAVE");
    expect(wav.chunks).toEqual(["fmt ", "LIST", "unid", "data"]);
    expect(wav.rate).toBe(8000);
    expect(wav.audio).toEqual(voice);
    expect(wav.names.IART).toBeTruthy();
    expect(wav.names.INAM).toBeTruthy();
    expect(wav.names.IPRD).toBe("BCDx36HP");
    expect(wav.names.ICRD).toBe((name ?? "").replace(/[-_]/g, "").replace(".wav", ""));
  });

  it("goes through the library's own feed routines: on, peek, skip, pull", async () => {
    const emu = createEmulator({ timing: { gsiLagMs: 0, msiLagMs: 0, listLoadMs: 0 }, replyDelayMs: 0 });
    const conn = new Connection(emu.port, { timeout: 500, classifier: classifierFrom(COMMANDS) });
    await conn.open();
    open.push(conn);
    const s = new Scanner(conn, data, { model: "SDS100" });
    await setAudioFeed(s, true);
    const call = { list: "Fairfield County", system: "Danbury", department: "Fire", channel: "Fire Dispatch" };
    emu.radio.feed.record(call, new Date(2026, 9, 8, 9, 0, 0), new Date(2026, 9, 8, 9, 0, 3), new Uint8Array(3 * SAMPLE_RATE * 2));
    emu.radio.feed.record({ ...call, channel: "Fireground 2" }, new Date(2026, 9, 8, 9, 1, 0), new Date(2026, 9, 8, 9, 1, 2), new Uint8Array(2 * SAMPLE_RATE * 2));
    expect((await peekRecording(s))?.name).toBe("2026-10-08_09-00-00.wav");
    expect((await skipRecording(s))?.name).toBe("2026-10-08_09-00-00.wav");
    const pulled = await pullRecording(s);
    expect(pulled).toMatchObject({ name: "2026-10-08_09-01-00.wav", date: "10/08/2026 09:01:02" });
    const wav = readWav(pulled?.wav ?? new Uint8Array());
    expect(wav.names).toMatchObject({ IART: "Danbury", IGNR: "Fire", INAM: "Fireground 2", ISBJ: "Fairfield County", ICRD: "20261008090100" });
    expect(wav.audio).toHaveLength(2 * SAMPLE_RATE * 2);
    expect(await pullRecording(s)).toBeNull();
  });

  it("refuses the feed in a menu, as the radio does", () => {
    const emu = createEmulator({ timing: { gsiLagMs: 0, msiLagMs: 0 } });
    emu.radio.reply("KEY,M,P");
    expect(fieldsOf(emu.radio.reply(auf("STS", "ON")))).toEqual(["STS", "NG"]);
    emu.stop();
  });
});

describe("the emulated radio's pushed status (PSI)", () => {
  it("pushes GSI's document every interval until PSI,0, and says Unmute while a call is heard", () => {
    const t = fakeTime();
    const emu = createEmulator({ clock: t.clock, timers: t.timers, timing: { gsiLagMs: 0, msiLagMs: 0 } });
    const r = emu.radio;
    const pushed: string[] = [];
    r.push = (text) => pushed.push(text);
    expect(r.reply("PSI,250")).toBeNull();
    t.advance(0);
    expect(pushed).toHaveLength(1);
    expect(pushed[0]).toMatch(/^PSI,<XML>,\r<\?xml[^]*<ScannerInfo[^]*<\/ScannerInfo>$/);
    t.advance(1000);
    expect(pushed).toHaveLength(5);
    expect(r.reply("PSI")).toBe("PSI,250");
    // a call comes in within ten seconds; while it is heard the push says Unmute
    let unmuted = false;
    for (let i = 0; i < 40 && !unmuted; i++) {
      t.advance(250);
      unmuted = r.receiving && (pushed.at(-1) ?? "").includes('Mute="Unmute"');
    }
    expect(unmuted).toBe(true);
    expect(r.reply("PSI,0")).toBe("PSI,OK");
    const count = pushed.length;
    t.advance(5000);
    expect(pushed).toHaveLength(count);
    expect(r.reply("PWF,1,ON")).toBe("PWF,OK");
    emu.stop();
  });
});
