import { afterEach, describe, expect, it } from "vitest";
import { Connection, Scanner, ScriptedPort, classifierFrom, createApi, peekRecording, pullRecording, setAudioFeed, skipRecording, type ScannerData } from "../src/core/index.js";
import { COMMANDS, ENUMS, MODEL_RECORDS, SCAN_RULES, SENTINELS } from "../src/data/index.js";

const data: ScannerData = { commands: COMMANDS, enums: ENUMS, scanRules: SCAN_RULES, sentinels: SENTINELS, models: MODEL_RECORDS };
const open: Connection[] = [];
afterEach(async () => {
  for (const c of open.splice(0)) await c.close();
});

/** A tab-layer reply with its checksum: the byte sum modulo 65536. */
const tab = (...fields: string[]) => {
  const text = ["AUF", ...fields].join("\t") + "\t";
  let sum = 0;
  for (const ch of text) sum += ch.charCodeAt(0);
  return text + String(sum % 65536) + "\r";
};

/** A radio with one 5000-byte recording waiting; block 2 arrives garbled once. */
function feedRadio() {
  const file = new Uint8Array(5000).map((_, i) => i % 251);
  const blocks = [0, 2048, 4096].map((at) => file.slice(at, at + 2048));
  const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, "0").toUpperCase()).join("");
  let on = false;
  let open: boolean | null = null; // null: no file accepted yet
  let next = 0;
  let garbled = false;
  let left = 1;
  const handler = (line: string): string | undefined => {
    const f = line.split("\t");
    if (f[0] !== "AUF") return "ERR\r";
    const [sub, ...rest] = f.slice(1, -1);
    if (sub === "STS") {
      if (rest[0] === "ON" || rest[0] === "OFF") {
        on = rest[0] === "ON";
        open = null;
        return tab("STS", "OK");
      }
      return tab("STS", on ? "ON" : "OFF");
    }
    if (sub === "INFO") {
      if (rest[0] === "ACK") {
        open = true;
        next = 0;
        return undefined;
      }
      if (!on || open) return tab("INFO", "NG");
      return left ? tab("INFO", "2026-10-05_21-51-47.wav", "5000", "10/05/2026 21:51:50") : tab("INFO", "", "", "");
    }
    if (sub === "DATA") {
      if (!open) return tab("DATA", "NG");
      if (rest[0] === "ACK") next++;
      if (next === blocks.length) return tab("DATA", "EOT");
      if (next > blocks.length) {
        open = null;
        left--;
        return undefined;
      }
      if (next === 1 && !garbled) {
        garbled = true;
        return tab("DATA", "2", "ZZ");
      }
      return tab("DATA", String(next + 1), hex(blocks[next] as Uint8Array));
    }
    return tab(sub ?? "", "ERR");
  };
  return { file, handler };
}

async function radio() {
  const { file, handler } = feedRadio();
  const port = new ScriptedPort({ handler });
  const conn = new Connection(port, { timeout: 300, classifier: classifierFrom(COMMANDS) });
  await conn.open();
  open.push(conn);
  return { file, port, scanner: new Scanner(conn, data) };
}

describe("the audio feed (AUF)", () => {
  it("pulls a recording whole, asks again for a garbled block, and then reports none left", async () => {
    const { file, port, scanner } = await radio();
    await setAudioFeed(scanner, true);
    const recording = await pullRecording(scanner);
    expect(recording).toMatchObject({ name: "2026-10-05_21-51-47.wav", size: 5000, date: "10/05/2026 21:51:50" });
    expect(recording?.wav).toEqual(file);
    expect(port.written.some((l) => l.startsWith("AUF\tDATA\tNAK\t2\t"))).toBe(true);
    expect(await pullRecording(scanner)).toBeNull();
  });

  it("is refused while the feed is off, clears a transfer left open, and is served over HTTP as base64", async () => {
    const { file, scanner } = await radio();
    const api = createApi(scanner);
    await expect(api.call("POST", "/v1/audio-feed/next")).rejects.toThrow(/feed is off/);
    await api.call("PUT", "/v1/audio-feed", { on: true });
    // a file accepted and never finished: INFO answers NG, so the pull turns the feed off and on and asks again
    await scanner.connection.requestTab(["AUF", "INFO"]);
    await scanner.connection.requestTab(["AUF", "INFO", "ACK"], { response: false });
    const reply = (await api.call("POST", "/v1/audio-feed/next")) as { recording: { name: string; wav_base64: string } | null };
    expect(reply.recording?.name).toBe("2026-10-05_21-51-47.wav");
    expect(Uint8Array.from(Buffer.from(reply.recording?.wav_base64 ?? "", "base64"))).toEqual(file);
    expect(await api.call("GET", "/v1/audio-feed")).toEqual({ on: true });
    expect(await api.call("PUT", "/v1/audio-feed", { on: false })).toEqual({ on: false });
    await expect(api.call("POST", "/v1/audio-feed/next")).rejects.toThrow(/feed is off/);
  });

  it("sends nothing while the radio hears a transmission (a command then beeps into the recording)", async () => {
    const { port, scanner } = await radio();
    await setAudioFeed(scanner, true);
    await scanner.push(100);
    const status = (mute: string) => port.emit(`PSI,<XML>,\r<ScannerInfo Mode="Trunk Scan" V_Screen="trunk_scan"><Property Mute="${mute}" VOL="5"/></ScannerInfo>\r`);
    await status("Unmute");
    await new Promise((r) => setTimeout(r, 20));
    const before = port.written.length;
    const pulling = pullRecording(scanner);
    await new Promise((r) => setTimeout(r, 300));
    expect(port.written.slice(before).filter((l) => l.startsWith("AUF"))).toEqual([]);
    await status("Mute");
    expect((await pulling)?.name).toBe("2026-10-05_21-51-47.wav");
  });
});

/** Two recordings waiting, oldest first; INFO opens a transfer (a second INFO is NG until STS resets it); INFO CAN drops the file. */
function queueRadio() {
  const files = [
    ["2026-10-06_13-15-57.wav", "19000", "10/06/2026 13:15:58"],
    ["2026-10-06_13-16-51.wav", "66360", "10/06/2026 13:16:54"],
  ];
  let opened = false;
  const handler = (line: string): string | undefined => {
    const [, sub, ...rest] = line.split("\t").slice(0, -1);
    if (sub === "STS") {
      opened = false;
      return rest[0] ? tab("STS", "OK") : tab("STS", "ON");
    }
    if (sub === "INFO" && rest[0] === "CAN") {
      files.shift();
      opened = false;
      return undefined;
    }
    if (sub === "INFO") {
      if (opened) return tab("INFO", "NG");
      if (!files.length) return tab("INFO", "", "", "");
      opened = true;
      return tab("INFO", ...(files[0] as string[]));
    }
    return tab(sub ?? "", "ERR");
  };
  return { files, handler };
}

describe("the audio feed's queue", () => {
  it("is peeked without taking anything, oldest first, and a skip drops one without sending it", async () => {
    const { files, handler } = queueRadio();
    const conn = new Connection(new ScriptedPort({ handler }), { timeout: 300, classifier: classifierFrom(COMMANDS) });
    await conn.open();
    open.push(conn);
    const scanner = new Scanner(conn, data);
    expect(await peekRecording(scanner)).toEqual({ name: "2026-10-06_13-15-57.wav", size: 19000, date: "10/06/2026 13:15:58" });
    // a peek leaves no transfer open: the same file again
    expect((await peekRecording(scanner))?.name).toBe("2026-10-06_13-15-57.wav");
    // only what is older than a time: the 13:15:57 call, not the 13:16:51 one after it
    expect((await skipRecording(scanner, { before: "20261006131600" }))?.name).toBe("2026-10-06_13-15-57.wav");
    expect(await skipRecording(scanner, { before: "20261006131600" })).toBeNull();
    expect(files.length).toBe(1);
    expect((await peekRecording(scanner))?.name).toBe("2026-10-06_13-16-51.wav");
    expect((await skipRecording(scanner))?.name).toBe("2026-10-06_13-16-51.wav");
    expect(await peekRecording(scanner)).toBeNull();
    expect(await skipRecording(scanner)).toBeNull();
  });
});
