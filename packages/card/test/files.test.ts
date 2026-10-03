import { describe, expect, it } from "vitest";
import {
  avoidKind,
  colorHexOf,
  colorNameOf,
  databaseAgeDays,
  discoveryField,
  DISPLAY_LAYOUTS,
  displayColorsRecord,
  displayItemsRecord,
  F_LIST,
  activeColumns,
  flistField,
  formatFileTimestamp,
  formatScannerInf,
  HpdbError,
  indexHpdb,
  indexStateFile,
  isValidDiscoveryName,
  logField,
  newDiscovery,
  newDiscoveryRow,
  parseAppData,
  parseAvoidFile,
  parseDiscovery,
  parseDiscoveryLog,
  parseFileTimestamp,
  parseFList,
  parseHpdbConfig,
  parseProfile,
  parseScannerInf,
  readDisplayColors,
  readDisplayItems,
  scanPositionRecord,
  SCANNER_COLORS,
  sectionRows,
  serializeAvoidFile,
  serializeDiscovery,
  serializeFList,
  serializeTabDocument,
  newTabDocument,
  headerRecords,
} from "../src/index.js";
import { fixture, fixtureFiles } from "./helpers.js";

describe("f_list.cfg (FS2 p.29)", () => {
  it("has 116 columns and round-trips", () => {
    expect(activeColumns(F_LIST)).toHaveLength(116);
    const text = fixture("favorites_lists/f_list.cfg");
    const f = parseFList(text);
    expect(serializeFList(f)).toBe(text);
    expect(f.entries.map((e) => [flistField(e, "name"), flistField(e, "fileName"), flistField(e, "monitor")])).toEqual([
      ["Lakeside Trunked", "f_000001.hpd", "On"],
      ["Hilltop Conventional", "f_000003.hpd", "Off"],
    ]);
  });
});

describe("discvery.cfg (FS2 p.44)", () => {
  it("round-trips and reads the sessions", () => {
    const text = fixture("discvery.cfg");
    const d = parseDiscovery(text);
    expect(serializeDiscovery(d)).toBe(text);
    const [conv, trunk] = d.records;
    if (!conv || !trunk) throw new Error("two sessions expected");
    expect(discoveryField(conv, "lower")).toBe("156000000");
    expect(discoveryField(conv, "timeOut")).toBe("0");
    expect(discoveryField(trunk, "siteName")).toBe("Lakeside North");
  });

  it("leaves the scanner-owned fields of a new trunk session empty", () => {
    const d = newDiscovery();
    d.records.push(newDiscoveryRow("TrunkDiscovery", { name: "New", systemName: "should be cleared" }));
    expect(serializeDiscovery(d)).toBe("TargetModel\tBCDx36HP\r\nFormatVersion\t1.00\r\nTrunkDiscovery\t\tNew\t2\tAll\tOn\t30\t\t\t\t\t\t\t0\tOff\r\n");
    expect(isValidDiscoveryName("x".repeat(32))).toBe(true);
    expect(isValidDiscoveryName("x".repeat(33))).toBe(false);
    expect(isValidDiscoveryName("")).toBe(false);
  });

  it("reads a discovery summary log (FS2 p.50-51)", () => {
    const log = parseDiscoveryLog(fixture("discovery/Conventional/Marine_RUN0001/summary.log"));
    expect(log.runInfo?.tag).toBe("RunInfo_C");
    if (log.runInfo) expect(logField(log.runInfo, "lower")).toBe("156000000");
    expect(log.rows.map((r) => logField(r, "frequency"))).toEqual(["156800000", "157100000"]);
    expect(log.rows[1] ? logField(log.rows[1], "audioOption") : "").toBe("TONE=C100.0");
  });
});

describe("scanner.inf (FS2 p.18)", () => {
  it("reads the Scanner row, trimming the firmware version's trailing space", () => {
    const info = parseScannerInf(fixture("scanner.inf"));
    expect(info).toMatchObject({ model: "SDS100", esn: "TEST-0000", firmwareVersion: "1.00.00", registryVersion: "01", subCpuVersion: "1.00.00", btVersion: "", hasHeader: true });
    expect(parseScannerInf("TargetModel\tBCDx36HP\r\n")).toBeNull();
  });

  it("writes one, with BT_Ver only when set", () => {
    const base = { model: "SDS150", esn: "TEST-0001", firmwareVersion: "1.00.00", registryVersion: "01", zipVersion: "1.00.00", cityVersion: "1.00.00", wifiVersion: "0", subCpuVersion: "1.00.00" };
    expect(formatScannerInf({ ...base, btVersion: "" })).toBe("TargetModel\tBCDx36HP\r\nFormatVersion\t1.00\r\nScanner\tSDS150\tTEST-0001\t1.00.00\t01\t\t1.00.00\t1.00.00\t0\t1.00.00\r\n");
    expect(formatScannerInf({ ...base, btVersion: "2.0" })).toContain("\t1.00.00\t2.0\r\n");
  });
});

describe("hpdb.cfg and the state files (FS2 p.18-19)", () => {
  const cfg = parseHpdbConfig(fixture("HPDB/hpdb.cfg"));

  it("reads the version, states, counties and the locate tables", () => {
    expect(cfg.dateModified).toBe("01/15/2026 17:00:00");
    expect(cfg.states.map((s) => s.stateId)).toEqual([0, 900, 901]);
    expect(cfg.states[1]).toEqual({ stateId: 900, countryId: 1, name: "Test Province", shortName: "TP" });
    expect(cfg.counties.filter((c) => c.stateId === 900).map((c) => c.name)).toEqual(["North Pine", "Cedar Grove"]);
    expect(cfg.locate[0]).toMatchObject({ stateId: 900, trunkId: 990001, siteId: 990011, lmSystemId: "1A2", lat: 45.5 });
    expect(cfg.locateFrequencies).toEqual([{ frequency: 851012500, types: "010" }]);
    expect(cfg.other).toEqual([]);
  });

  it("dates the database, and says so when it cannot", () => {
    expect(databaseAgeDays(cfg, new Date(2026, 0, 25, 17, 0, 0))).toBe(10);
    expect(databaseAgeDays({ dateModified: null })).toBeNull();
    expect(databaseAgeDays({ dateModified: "02/31/2026 00:00:00" })).toBeNull();
  });

  it("indexes a state file into systems, departments and channels", () => {
    const systems = indexStateFile(fixture("HPDB/s_000900.hpd"), 900);
    expect(systems.map((s) => [s.name, s.kind, s.systemType])).toEqual([
      ["North Pine", "conventional", "Conventional"],
      ["Test Province Interop", "trunked", "P25Standard"],
    ]);
    const trunk = systems[1];
    expect(trunk?.countyIds).toEqual([9100, 9101]);
    expect(trunk?.departments.map((d) => [d.kind, d.name, d.channels.length])).toEqual([
      ["site", "Pine Falls", 2],
      ["tgroup", "Interop", 2],
    ]);
    expect(systems[0]?.departments[0]?.channels[0]).toMatchObject({ id: 990201, name: "Fire Dispatch", frequency: 154130000, audioOption: "TONE=C100.0", serviceType: 3, kind: "cfreq" });
  });

  it("indexes a whole database, skipping a state file that is missing", async () => {
    const files = fixtureFiles();
    const read = (name: string): string | undefined => files[`HPDB/${name}`];
    const seen: string[] = [];
    const idx = await indexHpdb(read, { onProgress: (p) => seen.push(`${p.done}/${p.total} ${p.state}`) });
    expect(seen).toEqual(["1/3 _MultipleStates", "2/3 Test Province", "3/3 Sample Territory"]);
    expect(idx.summaries.map((s) => s.stateId)).toEqual([900, 901]);
    expect(idx.systems).toHaveLength(3);
    expect((await indexHpdb(read, { stateIds: [901] })).systems.map((s) => s.name)).toEqual(["Elm Valley"]);
    const signal = { aborted: false };
    const partial = await indexHpdb(read, { signal, onProgress: () => (signal.aborted = true) });
    expect(partial.summaries).toEqual([]);
    await expect(indexHpdb(() => undefined)).rejects.toThrow(HpdbError);
  });
});

describe("avoid files (FS2 p.45)", () => {
  it("reads the four forms and writes them back", () => {
    const text = fixture("HPDB/s_000900.avd");
    const entries = parseAvoidFile(text);
    expect(entries.map(avoidKind)).toEqual(["system", "site", "department", "channel"]);
    expect(serializeAvoidFile(entries)).toBe(text);
  });
});

describe("app_data.cfg (FS2 p.46-49)", () => {
  it("reads the mode, the scan list and the wrapped scan positions", () => {
    const a = parseAppData(fixture("app_data.cfg"));
    expect(a).toMatchObject({ mode: "ScanHold", systemHold: "On", deptHold: "Off", scanListType: "FavoritesList", scanListName: "Lakeside Trunked", quickSearchFrequency: "01540000", closeCall: false });
    expect(a.positions.map((p) => [p.tag, p.hold, p.record.tag])).toEqual([
      ["ScanTrunkSystem", true, "Trunk"],
      ["ScanSite", false, "Site"],
      ["ScanT-Group", false, "T-Group"],
      ["ScanTGID", undefined, "TGID"],
    ]);
    expect(a.positions[0]?.record.fields).toHaveLength(21);
    const lines = fixture("app_data.cfg").split("\r\n");
    for (const p of a.positions) expect(lines).toContain(serializeTabDocument(newTabDocument([scanPositionRecord(p)])).slice(0, -2));
  });

  it("keeps rows it does not know", () => {
    const text = serializeTabDocument(newTabDocument([...headerRecords(), { tag: "CloseCall", fields: [] }, { tag: "Mystery", fields: ["1"] }]));
    const a = parseAppData(text);
    expect(a.closeCall).toBe(true);
    expect(a.other).toEqual([{ tag: "Mystery", fields: ["1"] }]);
  });
});

describe("display customisation (FS2 p.28-43, p.56-59)", () => {
  it("has the seven layouts and the 147 colours", () => {
    expect(DISPLAY_LAYOUTS.find((l) => l.name === "Simple Trunk")).toEqual({ name: "Simple Trunk", dispLayoutId: 2, colorLayoutId: 6 });
    expect(SCANNER_COLORS).toHaveLength(147);
    expect(new Set(SCANNER_COLORS.map(([n]) => n.toLowerCase())).size).toBe(147);
    expect(colorHexOf("orangered")).toBe("ff4600");
    expect(colorNameOf("FF8800")).toBe("Darkorange");
    expect(colorNameOf("123456")).toBe("123456");
  });

  it("reads and writes the item and colour rows", () => {
    const p = parseProfile(fixture("profile.cfg"));
    const [items] = sectionRows(p, "DispOptItems");
    const [colors] = sectionRows(p, "DispColors");
    if (!items || !colors) throw new Error("display rows expected");
    const d = readDisplayItems(items);
    expect(d).toEqual({ dispOptId: 1, dispLayoutId: 1, items: ["FL_Name", "Empty", "Frequency"] });
    expect(displayItemsRecord(d)).toEqual(items);
    const c = readDisplayColors(colors);
    expect(c.pairs[0]).toEqual({ text: "ff4600", back: "000000" });
    expect(displayColorsRecord(c)).toEqual(colors);
  });
});

describe("time stamps (FS2 p.7)", () => {
  it("formats and parses MM/DD/YYYY hh:mm:ss", () => {
    const d = new Date(2026, 0, 5, 7, 8, 9);
    expect(formatFileTimestamp(d)).toBe("01/05/2026 07:08:09");
    expect(parseFileTimestamp("01/05/2026 07:08:09")).toEqual(d);
    expect(parseFileTimestamp("03/04/2026")).toEqual(new Date(2026, 2, 4));
    expect(parseFileTimestamp("13/01/2026 00:00:00")).toBeNull();
    expect(parseFileTimestamp("nope")).toBeNull();
  });
});
