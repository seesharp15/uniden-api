import { afterEach, describe, expect, it } from "vitest";
import { Connection, Scanner, classifierFrom, cardChecksum, enterProgramMode, leaveProgramMode, listCardFolder, readCardFile, writeCardFile, type RadioPort, type ScannerData } from "../src/core/index.js";
import { COMMANDS, ENUMS, MODEL_RECORDS, SCAN_RULES, SENTINELS } from "../src/data/index.js";

const data: ScannerData = { commands: COMMANDS, enums: ENUMS, scanRules: SCAN_RULES, sentinels: SENTINELS, models: MODEL_RECORDS };
const open: Connection[] = [];
afterEach(async () => {
  for (const c of open.splice(0)) await c.close();
});

const enc = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));

/**
 * A radio with a card, as measured: program mode gates the file commands, FRX sends raw bytes then SUM,
 * FTX takes a size then the bytes. It loses the end of a write that comes in one burst bigger than 8 KB.
 */
function cardRadio(files: Record<string, Uint8Array>, options: { silentPrg?: boolean } = {}) {
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  let text = "";
  let prg = false;
  let opened: string | null = null;
  let incoming: { path: string; size: number; got: Uint8Array[] } | null = null;
  const sent: string[] = [];
  const reply = (s: string | Uint8Array) =>
    setTimeout(() => {
      try {
        controller.enqueue(typeof s === "string" ? enc(s) : s);
      } catch {
        /* the test closed the connection */
      }
    }, 1);
  const line = (l: string) => {
    sent.push(l);
    const [name, ...f] = l.split(",");
    if (name === "PSI") return;
    // a radio that goes into program mode without saying so (the SDS100, often)
    if (name === "PRG") return options.silentPrg ? undefined : reply("PRG,OK\r");
    if (name === "MSM") return reply("MSM,OK\r");
    if (!prg && ["DIR", "FPR", "FRX", "FTX"].includes(name ?? "")) return reply(`${name},NG\r`);
    if (name === "DIR") {
      const folder = f[0] ?? "";
      const rows = Object.entries(files).filter(([p]) => p.slice(0, p.lastIndexOf("/")) === folder).map(([p, d]) => `  <FILE Name="${p.slice(p.lastIndexOf("/") + 1)}" Date="2026/10/05_21:00:00" Size="${d.length}"/>`);
      return reply(`DIR,<XML>,\r<?xml version="1.0" encoding="utf-8"?>\r<DirInfo>\r  <DIR Name="HPDB" Date="2026/10/05_21:00:00"/>\r${rows.join("\r")}\r</DirInfo>\r`);
    }
    if (name === "FPR") {
      const d = files[f[0] ?? ""];
      if (!d) return reply("FPR,ERR,0001\r");
      opened = f[0] ?? null;
      return reply(`FPR,OK,${d.length}\r`);
    }
    if (name === "FRX") {
      const d = files[opened ?? ""] ?? new Uint8Array(0);
      reply(d);
      return reply(`SUM=${cardChecksum(d)}\r`);
    }
    if (name === "FTX") {
      incoming = { path: f[0] ?? "", size: Number(f[1]), got: [] };
      return reply("FTX,OK\r");
    }
    reply("ERR\r");
  };
  const writable = new WritableStream<Uint8Array>({
    write(chunk) {
      if (incoming) {
        const kept = chunk.length > 8192 ? chunk.subarray(0, 8192) : chunk;
        incoming.got.push(kept);
        const have = incoming.got.reduce((n, c) => n + c.length, 0);
        if (have >= incoming.size) {
          const all = new Uint8Array(have);
          let at = 0;
          for (const c of incoming.got) {
            all.set(c, at);
            at += c.length;
          }
          files[incoming.path] = all.subarray(0, incoming.size);
          reply(`SUM=${cardChecksum(files[incoming.path] as Uint8Array)}\r`);
          incoming = null;
        }
        return;
      }
      for (const b of chunk) text += String.fromCharCode(b);
      for (let end = text.indexOf("\r"); end >= 0; end = text.indexOf("\r")) {
        const l = text.slice(0, end);
        text = text.slice(end + 1);
        if (l === "PRG") prg = true;
        line(l);
      }
    },
  });
  const port: RadioPort = {
    readable: new ReadableStream<Uint8Array>({ start: (c) => void (controller = c) }),
    writable,
    open: () => Promise.resolve(),
    close: () => Promise.resolve(),
  };
  return { port, files, sent };
}

async function radio(files: Record<string, Uint8Array>, options: { silentPrg?: boolean } = {}) {
  const r = cardRadio(files, options);
  const conn = new Connection(r.port, { timeout: 2000, classifier: classifierFrom(COMMANDS) });
  await conn.open();
  open.push(conn);
  return { ...r, scanner: new Scanner(conn, data) };
}

describe("the SD card over serial", () => {
  // a list file is tab text with CR LF line ends: the reader must not split it on them
  const list = enc("TargetModel\tBCDx36HP\r\nFormatVersion\t1.00\r\n" + "C-Freq\t\t\tDispatch\tOff\t151820000\tNFM\t\t17\r\n".repeat(300));

  it("is refused outside program mode, then lists a folder and reads a file whole", async () => {
    const { scanner, sent } = await radio({ "/BCDx36HP/favorites_lists/f_000001.hpd": list });
    await expect(listCardFolder(scanner, "/BCDx36HP/favorites_lists")).rejects.toThrow();
    await enterProgramMode(scanner, { settleMs: 10 });
    expect(sent.slice(1, 3)).toEqual(["PSI,0", "PRG"]);
    expect(await listCardFolder(scanner, "/BCDx36HP/favorites_lists")).toEqual([
      { name: "HPDB", isDir: true, date: "2026/10/05_21:00:00", size: null },
      { name: "f_000001.hpd", isDir: false, date: "2026/10/05_21:00:00", size: list.length },
    ]);
    const file = await readCardFile(scanner, "/BCDx36HP/favorites_lists/f_000001.hpd");
    expect(file.data).toEqual(list);
    expect(file.sumOk).toBe(true);
    // the connection reads replies normally after a raw file
    expect((await listCardFolder(scanner, "/BCDx36HP/favorites_lists")).length).toBe(2);
  });

  it("takes program mode as entered when DIR answers, though PRG never did", async () => {
    const { scanner, sent } = await radio({ "/BCDx36HP/favorites_lists/f_000001.hpd": list }, { silentPrg: true });
    const started = Date.now();
    await enterProgramMode(scanner, { settleMs: 10, replyMs: 50 });
    expect(Date.now() - started).toBeLessThan(1500);
    expect(sent.slice(0, 3)).toEqual(["PSI,0", "PRG", "DIR,/BCDx36HP"]);
    // and the link still works
    expect((await listCardFolder(scanner, "/BCDx36HP/favorites_lists")).length).toBe(2);
  });

  it("writes a file in paced pieces that the radio takes whole, and leaves with MSM", async () => {
    const big = new Uint8Array(40_000).map((_, i) => (i * 7) % 256);
    const { scanner, files, sent } = await radio({});
    await enterProgramMode(scanner, { settleMs: 10 });
    await writeCardFile(scanner, "/BCDx36HP/favorites_lists/f_000002.hpd", big);
    expect(files["/BCDx36HP/favorites_lists/f_000002.hpd"]).toEqual(big);
    expect((await readCardFile(scanner, "/BCDx36HP/favorites_lists/f_000002.hpd")).data).toEqual(big);
    await leaveProgramMode(scanner, 1);
    expect(sent.at(-1)).toBe("MSM,1");
  });

  it("refuses a write whose checksum the radio does not confirm (bytes lost in one burst)", async () => {
    const big = new Uint8Array(20_000).fill(7);
    const { scanner } = await radio({});
    await enterProgramMode(scanner, { settleMs: 10 });
    // one piece: the radio keeps 8 KB of it and waits for the rest, so no SUM comes
    await expect(writeCardFile(scanner, "/BCDx36HP/x.bin", big, { chunk: big.length, paceMs: 0 })).rejects.toThrow();
  }, 20_000);
});
