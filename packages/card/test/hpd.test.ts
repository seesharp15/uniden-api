import { describe, expect, it } from "vitest";
import {
  activeColumns,
  addAttribute,
  attributeOf,
  attributesOf,
  countChannels,
  emptySystem,
  hpdField,
  hpdFieldIfAny,
  HPD_SCHEMAS,
  isValidValue,
  makeHpdRecord,
  newHpdFile,
  parseHpdFile,
  serializeHpdFile,
  setAttribute,
  setHpdField,
  systemName,
  systemType,
  toFavoritesSystem,
  walkChannels,
} from "../src/index.js";
import { fixture } from "./helpers.js";

describe("the .hpd records (FS2 p.11-17)", () => {
  it.each([
    ["Conventional", 14],
    ["Trunk", 21],
    ["Site", 18],
    ["T-Freq", 7],
    ["C-Group", 10],
    ["T-Group", 9],
    ["C-Freq", 17],
    ["TGID", 16],
    ["UnitIds", 8],
    ["FleetMap", 9],
    ["DQKs_Status", 101],
    ["Rectangle", 5],
    ["BandPlan_Mot", 25],
    ["BandPlan_P25", 33],
  ])("%s has %i fields", (tag, n) => {
    const schema = HPD_SCHEMAS[tag];
    expect(schema).toBeDefined();
    if (schema) expect(activeColumns(schema)).toHaveLength(n);
  });

  it("adds P25 CCH Type to Site only in the extended (SDS150) layout", () => {
    const site = HPD_SCHEMAS.Site;
    if (!site) throw new Error("no Site schema");
    expect(activeColumns(site, { extended: true })).toHaveLength(19);
    expect(makeHpdRecord("Site", {}, { extended: true }).fields[18]).toBe("FDMA");
  });

  it("checks values against the schema", () => {
    const trunk = HPD_SCHEMAS.Trunk?.columns ?? [];
    const alertTone = trunk.find((c) => c.key === "alertTone");
    const tgid = HPD_SCHEMAS.TGID?.columns.find((c) => c.key === "alertTone");
    if (!alertTone || !tgid) throw new Error("missing columns");
    // FS2 p.12: the Trunk emergency alert tone allows 0; channel alert tones do not
    expect(isValidValue(alertTone, "0")).toBe(true);
    expect(isValidValue(tgid, "0")).toBe(false);
    const waiting = trunk.find((c) => c.key === "statusBit");
    if (waiting) expect(isValidValue(waiting, "Maybe")).toBe(false);
  });
});

describe("a favorites list as a tree", () => {
  const text = fixture("favorites_lists/f_000001.hpd");
  const file = parseHpdFile(text);

  it("round-trips byte for byte", () => {
    expect(serializeHpdFile(file)).toBe(text);
    expect(serializeHpdFile(parseHpdFile(fixture("favorites_lists/f_000003.hpd")))).toBe(fixture("favorites_lists/f_000003.hpd"));
  });

  it("places every row under its system, site or department", () => {
    expect(file.leading).toEqual([]);
    expect(file.systems.map(systemName)).toEqual(["Lakeside Regional Trunk", "Lakeside Utility DMR"]);
    const [moto, dmr] = file.systems;
    if (!moto || !dmr) throw new Error("two systems expected");
    expect(systemType(moto)).toBe("Motorola");
    expect(moto.attributes.map((r) => r.tag)).toEqual(["FleetMap", "UnitIds", "AvoidTgids", "DQKs_Status"]);
    expect(attributesOf(moto, "AvoidTgids")[0]?.fields.slice(1)).toEqual(["2032", "2048"]);
    expect(moto.sites.map((s) => hpdField(s.rec, "name"))).toEqual(["Lakeside North", "Lakeside South"]);
    expect(moto.sites[0]?.attributes.map((r) => r.tag)).toEqual(["Rectangle", "BandPlan_Mot"]);
    expect(moto.sites[0]?.freqs.map((r) => hpdField(r, "frequency"))).toEqual(["851012500", "851262500", "851512500"]);
    expect(moto.groups.map((g) => g.channels.length)).toEqual([3, 1]);
    expect(dmr.sites[0]?.freqs.map((r) => hpdField(r, "subCode"))).toEqual(["1", "Srch"]);
    expect(countChannels(file)).toBe(5);
    expect([...walkChannels(file)].map((c) => hpdField(c.channel, "tgid"))).toEqual(["2000", "2016", "i1001", "3008", "9001"]);
  });

  it("reads fields by name, and empty for a column a record lacks", () => {
    const site = file.systems[0]?.sites[0]?.rec;
    if (!site) throw new Error("no site");
    expect(hpdField(site, "filter")).toBe("");
    expect(hpdField(site, "locType")).toBe("Rectangles");
    expect(hpdFieldIfAny(site, "tgid")).toBe("");
    expect(() => hpdField(site, "nope")).toThrow(/Unknown column/);
  });

  it("keeps rows it does not know where they were", () => {
    const odd = text.replace("FleetMap\t", "FutureRow\tz\r\nFleetMap\t");
    expect(serializeHpdFile(parseHpdFile(odd))).toBe(odd);
    expect(parseHpdFile(odd).systems[0]?.attributes[0]?.tag).toBe("FutureRow");
  });
});

describe("editing", () => {
  it("adds attribute rows at their canonical place and replaces single ones", () => {
    const sys = emptySystem(makeHpdRecord("Trunk", { name: "New", systemType: "Motorola" }));
    addAttribute(sys, makeHpdRecord("DQKs_Status"));
    addAttribute(sys, makeHpdRecord("UnitIds", { name: "A", unitId: "5" }));
    addAttribute(sys, makeHpdRecord("FleetMap"));
    addAttribute(sys, makeHpdRecord("UnitIds", { name: "B", unitId: "6" }));
    expect(sys.attributes.map((r) => r.tag)).toEqual(["FleetMap", "UnitIds", "UnitIds", "DQKs_Status"]);
    setAttribute(sys, makeHpdRecord("FleetMap", { block0: "3" }));
    expect(attributesOf(sys, "FleetMap")).toHaveLength(1);
    expect(attributeOf(sys, "FleetMap")?.fields[1]).toBe("3");
  });

  it("writes a new file with the header and CR LF", () => {
    const f = newHpdFile();
    const sys = emptySystem(makeHpdRecord("Conventional", { name: "Test" }));
    f.systems.push(sys);
    const text = serializeHpdFile(f);
    expect(text.startsWith("TargetModel\tBCDx36HP\r\nFormatVersion\t1.00\r\nConventional\t\t\tTest\tOff\t\tConventional\tOff\tOff\t0\tOff\tOff\t400\tAuto\t8\r\n")).toBe(true);
    setHpdField(sys.rec, "holdTime", "5");
    expect(hpdField(sys.rec, "holdTime")).toBe("5");
  });
});

describe("a database system as a favorites system", () => {
  const state = parseHpdFile(fixture("HPDB/s_000900.hpd"));

  it("clears the ids, drops the area rows, adds department quick keys and fills the user columns", () => {
    const db = state.systems[1];
    if (!db) throw new Error("no trunk");
    const fav = toFavoritesSystem(db);
    expect(fav.rec.fields.slice(0, 2)).toEqual(["", ""]);
    expect(fav.attributes.map((r) => r.tag)).toEqual(["DQKs_Status"]);
    const site = fav.sites[0];
    if (!site) throw new Error("no site");
    expect(site.rec.fields[0]).toBe("");
    expect(hpdField(site.rec, "digitalWaitingTime")).toBe("400");
    expect(hpdField(site.rec, "nac")).toBe("3A1");
    expect(site.attributes[0]?.fields[0]).toBe("");
    expect(site.freqs[0]?.fields.slice(0, 4)).toEqual(["", "", "", "Off"]);
    const tg = fav.groups[0]?.channels[0];
    if (!tg) throw new Error("no talkgroup");
    expect(hpdField(tg, "delay")).toBe("2");
    expect(hpdField(tg, "serviceType")).toBe("11");
    // the source is untouched
    expect(db.rec.fields[0]).toBe("TrunkId=990001");
    expect(db.attributes.map((r) => r.tag)).toEqual(["AreaState", "AreaCounty", "AreaCounty"]);
  });
});
