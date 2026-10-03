import { describe, expect, it } from "vitest";
import {
  avoidFileName,
  CardWriteError,
  checkCardFile,
  classifyFirmwareFile,
  decodeHexTimestamp,
  detectCard,
  DirectoryHandleCard,
  encodeHexTimestamp,
  favoritesFileName,
  favoritesFileNumber,
  flistField,
  hpdbReader,
  indexHpdb,
  lowestFreeFavoritesNumber,
  MemoryCard,
  mergeFavoritesLists,
  orderPlan,
  parseFList,
  planFavoritesWrite,
  readCardFiles,
  readLogFiles,
  recordingFileName,
  removeFavoritesLists,
  stateFileName,
  stateIdOfFile,
  writePlan,
  type DirectoryHandleLike,
  type FileHandleLike,
} from "../src/index.js";
import { fixture, fixtureCard } from "./helpers.js";

const HEADER = "TargetModel\tBCDx36HP\r\nFormatVersion\t1.00\r\n";

describe("card layout and names (FS2 p.3-5)", () => {
  it("numbers favorites lists f_000001 to f_999999 and finds the lowest free one", () => {
    expect(favoritesFileName(4321)).toBe("f_004321.hpd");
    expect(() => favoritesFileName(0)).toThrow(RangeError);
    expect(() => favoritesFileName(1000000)).toThrow(RangeError);
    expect(favoritesFileNumber("F_004322.HPD")).toBe(4322);
    expect(favoritesFileNumber("f_000000.hpd")).toBeNull();
    expect(favoritesFileNumber("f_list.cfg")).toBeNull();
    expect(lowestFreeFavoritesNumber(["f_000001.hpd", "f_000003.hpd", "f_list.cfg"])).toBe(2);
    expect(lowestFreeFavoritesNumber([])).toBe(1);
  });

  it("names state and avoid files", () => {
    expect(stateFileName(0)).toBe("s_000000.hpd");
    expect(avoidFileName(9)).toBe("s_000009.avd");
    expect(stateIdOfFile("s_000900.hpd")).toBe(900);
    expect(stateIdOfFile("s_000900.avd")).toBe(900);
    expect(stateIdOfFile("hpdb.cfg")).toBeNull();
  });

  it("decodes user_rec folder names by the FAT bit layout (FS2 p.5, with its erratum)", () => {
    expect(decodeHexTimestamp("4D786CAC")).toEqual({ year: 2018, month: 11, day: 24, hour: 13, minute: 37, second: 24 });
    expect(encodeHexTimestamp({ year: 2018, month: 11, day: 24, hour: 13, minute: 37, second: 24 })).toBe("4D786CAC");
    expect(decodeHexTimestamp("4D786CA")).toBeNull();
    expect(recordingFileName(new Date(2026, 0, 2, 3, 4, 5))).toBe("2026-01-02_03-04-05.wav");
  });

  it("classifies firmware files", () => {
    expect(classifyFirmwareFile("BCD536HP_V1_10_00.scn")).toEqual({ kind: "main", model: "BCD536HP", version: "1.10.00" });
    expect(classifyFirmwareFile("ZipTable_V1_00_00.dat")).toEqual({ kind: "zip", version: "1.00.00" });
    expect(classifyFirmwareFile("CityTable_V1_00_00.dat")).toEqual({ kind: "city", version: "1.00.00" });
    expect(classifyFirmwareFile("SDS-100_V1_24_00.bin")).toEqual({ kind: "main", model: "SDS100", version: "1.24.00" });
    expect(classifyFirmwareFile("SDS-100-SUB_V1_03_15.firm")).toEqual({ kind: "sub", model: "SDS100", version: "1.03.15" });
    expect(classifyFirmwareFile("BC-WF1_V1_02_00.bin")).toEqual({ kind: "wifi", version: "1.02.00" });
    expect(classifyFirmwareFile("readme.txt")).toEqual({ kind: "other" });
  });
});

describe("MemoryCard", () => {
  it("lists, reads, writes and removes", async () => {
    const card = new MemoryCard({ "a/b/c.txt": "x", "top.cfg": new Uint8Array([65]) });
    expect((await card.list("")).map((e) => `${e.kind}:${e.name}`)).toEqual(["dir:a", "file:top.cfg"]);
    expect(await card.list("a")).toEqual([{ name: "b", kind: "dir" }]);
    expect(await card.readText("top.cfg")).toBe("A");
    expect(await card.readText("missing")).toBeNull();
    await card.mkdir("x/y");
    expect(await card.exists("x")).toBe(true);
    await card.remove("a");
    expect(await card.exists("a/b/c.txt")).toBe(false);
    expect(await card.exists("a/b")).toBe(false);
  });
});

describe("reading a card", () => {
  it("detects what is on it", async () => {
    const card = fixtureCard();
    await card.writeBytes("firmware/SDS-100_V1_00_00.bin", new Uint8Array([1, 2, 3]));
    const info = await detectCard(card);
    expect(info.scanner?.model).toBe("SDS100");
    expect(info.hpdbDate).toBe("01/15/2026 17:00:00");
    expect(info.hpdbStates).toBe(3);
    expect(info.lists.map((l) => [l.name, l.fileName, l.monitor])).toEqual([
      ["Lakeside Trunked", "f_000001.hpd", true],
      ["Hilltop Conventional", "f_000003.hpd", false],
    ]);
    expect(info.lists[0]?.size).toBe(fixture("favorites_lists/f_000001.hpd").length);
    expect(info.firmware).toEqual(["SDS-100_V1_00_00.bin"]);
    expect(info.hasAppData).toBe(true);
    expect(info.warnings).toEqual([]);
  });

  it("warns when a list's file is missing, or the folder is not a card", async () => {
    const card = fixtureCard();
    await card.remove("favorites_lists/f_000003.hpd");
    expect((await detectCard(card)).warnings).toEqual(["f_list.cfg names f_000003.hpd, which is not on the card"]);
    expect((await detectCard(new MemoryCard())).warnings[0]).toMatch(/scanner.inf not found/);
  });

  it("reads the files an editor imports, the logs, and the database", async () => {
    const card = fixtureCard();
    expect(Object.keys(await readCardFiles(card)).sort()).toEqual([
      "HPDB/hpdb.cfg",
      "HPDB/s_000900.avd",
      "app_data.cfg",
      "discvery.cfg",
      "favorites_lists/f_000001.hpd",
      "favorites_lists/f_000003.hpd",
      "favorites_lists/f_list.cfg",
      "profile.cfg",
      "scanner.inf",
    ]);
    expect(Object.keys(await readLogFiles(card, "discovery"))).toEqual(["discovery/Conventional/Marine_RUN0001/summary.log"]);
    expect((await indexHpdb(hpdbReader(card))).systems).toHaveLength(3);
  });
});

/** A MemoryCard that records every change, to check the order of a write. */
class RecordingCard extends MemoryCard {
  readonly log: string[] = [];
  override writeBytes(path: string, bytes: Uint8Array): Promise<void> {
    this.log.push(`write ${path}`);
    return super.writeBytes(path, bytes);
  }
  override remove(path: string): Promise<void> {
    this.log.push(`delete ${path}`);
    return super.remove(path);
  }
}

describe("writing a card", () => {
  it("deletes first, writes hpdb.cfg last, then deletes app_data.cfg, and verifies", async () => {
    const card = new RecordingCard({ "app_data.cfg": HEADER + "ModeInfo\tScan\r\n", "favorites_lists/f_004321.hpd": HEADER });
    const progress: string[] = [];
    const res = await writePlan(
      card,
      {
        deletes: ["favorites_lists/*"],
        writes: [
          { path: "HPDB/hpdb.cfg", text: HEADER + "DateModified\t01/15/2026 17:00:00\r\n" },
          { path: "HPDB/s_000900.hpd", text: HEADER },
          { path: "profile.cfg", text: HEADER + "ProductName\tSDS100\r\n" },
        ],
      },
      { onProgress: (p) => progress.push(`${p.done}/${p.total}`) },
    );
    expect(card.log).toEqual(["delete favorites_lists/f_004321.hpd", "write HPDB/s_000900.hpd", "write profile.cfg", "write HPDB/hpdb.cfg", "delete app_data.cfg"]);
    expect(res).toEqual({ written: ["HPDB/s_000900.hpd", "profile.cfg", "HPDB/hpdb.cfg"], deleted: ["favorites_lists/f_004321.hpd", "app_data.cfg"], verified: true, mismatches: [] });
    expect(progress.at(-1)).toBe("6/6");
  });

  it("does not delete app_data.cfg when nothing is written", () => {
    expect(orderPlan({ writes: [], deletes: ["favorites_lists/f_000001.hpd"] }).finalDeletes).toEqual([]);
    expect(orderPlan({ writes: [{ path: "profile.cfg", text: HEADER }] }).finalDeletes).toEqual(["app_data.cfg"]);
  });

  it("refuses a plan with a bad file before touching the card", async () => {
    const card = new RecordingCard({ "app_data.cfg": HEADER });
    const bad = writePlan(card, {
      writes: [
        { path: "profile.cfg", text: HEADER },
        { path: "favorites_lists/f_000001.hpd", text: HEADER + "C-Freq\t\t\tCafé\r\n" },
        { path: "discvery.cfg", text: "ConvDiscovery\r\n" },
      ],
    });
    await expect(bad).rejects.toThrow(CardWriteError);
    await expect(bad).rejects.toThrow(/f_000001.hpd: character U\+00e9[\s\S]*discvery.cfg: does not start/);
    expect(card.log).toEqual([]);
    await expect(writePlan(card, { writes: [{ path: "app_data.cfg", text: HEADER }] })).rejects.toThrow(/scanner writes this file/);
    expect(checkCardFile({ path: "audio/notes.log", text: "free text\r\n" })).toBeNull();
  });

  it("reports a file that does not read back as written", async () => {
    class LossyCard extends MemoryCard {
      override readText(path: string): Promise<string | null> {
        return super.readText(path).then((t) => (t === null ? null : t.slice(1)));
      }
    }
    const res = await writePlan(new LossyCard(), { writes: [{ path: "profile.cfg", text: HEADER }] });
    expect(res.verified).toBe(false);
    expect(res.mismatches).toEqual(["profile.cfg"]);
  });
});

describe("adding favorites lists", () => {
  const listText = HEADER + "Conventional\t\t\tNew\tOff\t\tConventional\tOff\tOff\t0\tOff\tOff\t400\tAuto\t8\r\n";

  it("gives a new list the lowest free number and monitors it", () => {
    const current = parseFList(fixture("favorites_lists/f_list.cfg"));
    const m = mergeFavoritesLists(current, ["f_000001.hpd", "f_000003.hpd", "f_list.cfg"], [{ name: "Riverside", text: listText }]);
    expect(m.fileNames.get("Riverside")).toBe("f_000002.hpd");
    expect(m.writes.map((w) => w.path)).toEqual(["favorites_lists/f_000002.hpd", "favorites_lists/f_list.cfg"]);
    expect(m.flist.entries.map((e) => [flistField(e, "name"), flistField(e, "fileName"), flistField(e, "monitor")])).toEqual([
      ["Lakeside Trunked", "f_000001.hpd", "On"],
      ["Hilltop Conventional", "f_000003.hpd", "Off"],
      ["Riverside", "f_000002.hpd", "On"],
    ]);
    expect(m.flist.entries[2]?.fields).toHaveLength(116);
  });

  it("replaces a list of the same name in its own file, keeping its settings", () => {
    const current = parseFList(fixture("favorites_lists/f_list.cfg"));
    const m = mergeFavoritesLists(current, [], [{ name: "Hilltop Conventional", text: listText, entry: { quickKey: "7", fileName: "ignored.hpd" } }]);
    expect(m.fileNames.get("Hilltop Conventional")).toBe("f_000003.hpd");
    const e = m.flist.entries[1];
    if (!e) throw new Error("entry expected");
    expect([flistField(e, "fileName"), flistField(e, "monitor"), flistField(e, "quickKey")]).toEqual(["f_000003.hpd", "Off", "7"]);
    expect(m.flist.entries).toHaveLength(2);
  });

  it("never reuses the number of a stray file in the folder", () => {
    const m = mergeFavoritesLists(null, ["f_000001.hpd", "F_000002.HPD"], [{ name: "A", text: listText }, { name: "B", text: listText }]);
    expect([...m.fileNames.values()]).toEqual(["f_000003.hpd", "f_000004.hpd"]);
    expect(m.writes.at(-1)?.text.startsWith(HEADER)).toBe(true);
  });

  it("refuses names the scanner cannot show, and a name given twice", () => {
    expect(() => mergeFavoritesLists(null, [], [{ name: "Café", text: listText }])).toThrow(RangeError);
    expect(() => mergeFavoritesLists(null, [], [{ name: "", text: listText }])).toThrow(RangeError);
    expect(() => mergeFavoritesLists(null, [], [{ name: "x".repeat(65), text: listText }])).toThrow(RangeError);
    expect(() => mergeFavoritesLists(null, [], [{ name: "A", text: listText }, { name: "A", text: listText }])).toThrow(/twice/);
  });

  it("plans and writes the lists onto a card", async () => {
    const card = fixtureCard();
    const plan = await planFavoritesWrite(card, [{ name: "Riverside", text: listText }]);
    const res = await writePlan(card, plan);
    expect(res.verified).toBe(true);
    expect(await card.readText("favorites_lists/f_000002.hpd")).toBe(listText);
    expect(await card.exists("app_data.cfg")).toBe(false);
    expect((await detectCard(card)).lists.map((l) => l.name)).toEqual(["Lakeside Trunked", "Hilltop Conventional", "Riverside"]);
  });

  it("removes lists by name", async () => {
    const card = fixtureCard();
    const { flist, plan } = removeFavoritesLists(parseFList(fixture("favorites_lists/f_list.cfg")), ["Lakeside Trunked", "Not There"]);
    expect(flist.entries.map((e) => flistField(e, "name"))).toEqual(["Hilltop Conventional"]);
    await writePlan(card, plan);
    expect(await card.exists("favorites_lists/f_000001.hpd")).toBe(false);
    expect((await detectCard(card)).lists.map((l) => l.fileName)).toEqual(["f_000003.hpd"]);
  });
});

/** An in-memory stand-in for the File System Access API. */
function fakeDirectory(name: string, files: Map<string, Uint8Array>, prefix = ""): DirectoryHandleLike {
  const dirs = new Set<string>();
  const child = (n: string): string => (prefix ? `${prefix}/${n}` : n);
  const fileHandle = (path: string): FileHandleLike => ({
    kind: "file",
    name: path.slice(path.lastIndexOf("/") + 1),
    getFile: () => {
      const b = files.get(path) ?? new Uint8Array();
      return Promise.resolve({ size: b.length, lastModified: 0, arrayBuffer: () => Promise.resolve(b.slice().buffer) });
    },
    createWritable: () => {
      let data: Uint8Array = new Uint8Array();
      return Promise.resolve({
        write: (d: Uint8Array) => {
          data = d;
          return Promise.resolve();
        },
        close: () => {
          files.set(path, data);
          return Promise.resolve();
        },
      });
    },
  });
  const isDir = (p: string): boolean => dirs.has(p) || [...files.keys()].some((k) => k.startsWith(p + "/"));
  return {
    kind: "directory",
    name,
    getDirectoryHandle: (n, opts) => {
      if (!isDir(child(n))) {
        if (!opts?.create) return Promise.reject(new Error("NotFoundError"));
        dirs.add(child(n));
      }
      return Promise.resolve(fakeDirectory(n, files, child(n)));
    },
    getFileHandle: (n, opts) => {
      if (!files.has(child(n))) {
        if (!opts?.create) return Promise.reject(new Error("NotFoundError"));
        files.set(child(n), new Uint8Array());
      }
      return Promise.resolve(fileHandle(child(n)));
    },
    removeEntry: (n) => {
      for (const k of [...files.keys()]) if (k === child(n) || k.startsWith(child(n) + "/")) files.delete(k);
      dirs.delete(child(n));
      return Promise.resolve();
    },
    values: async function* () {
      const names = new Map<string, "file" | "dir">();
      for (const k of files.keys()) {
        if (prefix && !k.startsWith(prefix + "/")) continue;
        const rest = prefix ? k.slice(prefix.length + 1) : k;
        const [first = ""] = rest.split("/");
        names.set(first, rest.includes("/") ? "dir" : "file");
      }
      await Promise.resolve();
      for (const [n, kind] of names) yield kind === "file" ? fileHandle(child(n)) : fakeDirectory(n, files, child(n));
    },
    requestPermission: () => Promise.resolve("granted"),
  };
}

describe("a card through the File System Access API", () => {
  it("descends into BCDx36HP and reads, writes and removes", async () => {
    const files = new Map<string, Uint8Array>([["BCDx36HP/scanner.inf", new TextEncoder().encode(fixture("scanner.inf"))]]);
    const card = await DirectoryHandleCard.fromHandle(fakeDirectory("SDCARD", files));
    expect(card.label).toBe("BCDx36HP");
    expect((await detectCard(card)).scanner?.model).toBe("SDS100");
    await card.writeText("favorites_lists/f_000001.hpd", HEADER);
    expect(await card.readText("favorites_lists/f_000001.hpd")).toBe(HEADER);
    expect(await card.exists("favorites_lists")).toBe(true);
    expect((await card.list("favorites_lists")).map((e) => e.name)).toEqual(["f_000001.hpd"]);
    await card.remove("favorites_lists/f_000001.hpd");
    expect(await card.exists("favorites_lists/f_000001.hpd")).toBe(false);
    expect(await card.readText("nope/none.cfg")).toBeNull();
  });
});
