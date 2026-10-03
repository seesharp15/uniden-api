import { describe, expect, it } from "vitest";
import {
  activeColumns,
  appliesToFamily,
  currentLocation,
  enabledServiceTypes,
  getFrequencyList,
  getInterestingLocations,
  getProfileField,
  keyedRows,
  newProfile,
  parseProfile,
  PROFILE_SCHEMAS,
  PROFILE_SECTION_ORDER,
  profileFamily,
  sectionRow,
  serializeProfile,
  setFrequencyList,
  setProfileField,
  setServiceTypeEnabled,
  SINGLE_ROW_SECTIONS,
  squelchMax,
  volumeMax,
} from "../src/index.js";
import { fixture } from "./helpers.js";

describe("profile.cfg (FS2 p.19-28)", () => {
  it("builds a new profile with every section in order and the field counts real files carry", () => {
    const p = newProfile("SDS100");
    const text = serializeProfile(p);
    expect(text.startsWith("TargetModel\tBCDx36HP\r\nFormatVersion\t1.00\r\nProductName\tSDS100\r\n")).toBe(true);
    expect(serializeProfile(parseProfile(text))).toBe(text);
    let last = -1;
    for (const r of p.records) {
      const i = PROFILE_SECTION_ORDER.indexOf(r.tag);
      expect(i, r.tag).toBeGreaterThanOrEqual(last);
      last = i;
    }
    for (const t of SINGLE_ROW_SECTIONS) expect(p.records.filter((r) => r.tag === t), t).toHaveLength(1);
    const count = (tag: string): number => sectionRow(p, tag)?.fields.length ?? -1;
    expect(count("GlobalSetting")).toBe(20);
    expect(count("SearchCommon")).toBe(11);
    expect(count("GpsOption")).toBe(2);
    expect(count("DisplayOption")).toBe(13);
    expect(count("Backlight")).toBe(18);
    expect(count("RecordingOption")).toBe(1);
    expect(count("Waterfall")).toBe(20);
    expect(keyedRows(p, "LimitSearch").size).toBe(10);
    expect(keyedRows(p, "ToneOut").get(32)?.fields[1]).toBe("Tone-Out 31");
    expect(keyedRows(p, "BandDefault").size).toBe(31);
    expect(keyedRows(p, "WxSameList").get(5)?.fields[1]).toBe("SAME 4");
  });

  it("writes the SDS150 columns only in the extended layout", () => {
    const p = newProfile("SDS150", { extended: true });
    expect(sectionRow(p, "GpsOption")?.fields).toEqual(["DMS", "4800", "Off"]);
    expect(profileFamily(p)).toBe("SDS150");
  });

  it("names the product per family", () => {
    expect(getProfileField(newProfile("SDS200"), "ProductName", "model")).toBe("SDS200");
    expect(profileFamily(newProfile("SDS200"))).toBe("SDS200");
    expect(getProfileField(newProfile("BCDx36HP"), "ProductName", "model")).toBe("BCDx36");
  });

  it("reads and writes fields, keyed rows and frequency lists", () => {
    const p = newProfile("SDS100");
    setProfileField(p, "GlobalSetting", "volume", "12");
    expect(getProfileField(p, "GlobalSetting", "volume")).toBe("12");
    expect(() => {
      setProfileField(p, "LimitSearch", "name", "x");
    }).toThrow(/multi-row/);
    setFrequencyList(p, "AvoidFreqs", [462000000, 155000000, 155000000]);
    expect(getFrequencyList(p, "AvoidFreqs")).toEqual([155000000, 462000000]);
    const i = p.records.findIndex((r) => r.tag === "AvoidFreqs");
    expect(p.records[i - 1]?.tag).toBe("WfColors");
    expect(p.records[i + 1]?.tag).toBe("BandDefault");
    expect(p.records[i]?.fields).toHaveLength(17);
    setFrequencyList(p, "IfxFreqs", Array.from({ length: 20 }, (_, n) => 151000000 + n * 12500));
    expect(p.records.filter((r) => r.tag === "IfxFreqs")).toHaveLength(2);
    expect([...enabledServiceTypes(p)]).toEqual([1, 2, 3, 4, 208]);
    setServiceTypeEnabled(p, 216, true);
    setServiceTypeEnabled(p, 1, false);
    expect([...enabledServiceTypes(p)].sort((a, b) => a - b)).toEqual([2, 3, 4, 208, 216]);
    expect(() => {
      setServiceTypeEnabled(p, 300, true);
    }).toThrow();
  });

  it("round-trips the fixture profile, unknown sections included", () => {
    const text = fixture("profile.cfg");
    const p = parseProfile(text);
    expect(serializeProfile(p)).toBe(text);
    expect(p.records.at(-1)?.tag).toBe("FutureSetting");
    expect(getProfileField(p, "GlobalSetting", "volume")).toBe("5");
    expect(currentLocation(p)).toEqual({ lat: 0, lon: 0, range: 2.5 });
    expect(getInterestingLocations(p).map((r) => r.fields[0])).toEqual(["Home Base"]);
    expect(getFrequencyList(p, "AvoidFreqs")).toEqual([155000000, 162550000]);
  });

  it("knows which models a setting applies to, where FS2 says", () => {
    expect(appliesToFamily("Battery", "SDS200")).toBe(false);
    expect(appliesToFamily("Battery.batterySave", "SDS100")).toBe(true);
    expect(appliesToFamily("GpsOption.function", "SDS100")).toBe(false);
    expect(appliesToFamily("Backlight.dimmerMode", "SDS200")).toBe(true);
    expect(appliesToFamily("GlobalSetting.volume", "SDS150")).toBe(true);
    expect(volumeMax("SDS200")).toBe(29);
    expect(volumeMax("SDS100")).toBe(15);
    expect(squelchMax("SDS200")).toBe(19);
  });

  it("has a schema for every section in the order list", () => {
    for (const t of PROFILE_SECTION_ORDER) {
      const s = PROFILE_SCHEMAS[t];
      expect(s, t).toBeDefined();
      if (s) expect(activeColumns(s).length, t).toBeGreaterThan(0);
    }
  });
});
