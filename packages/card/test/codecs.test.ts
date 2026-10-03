import { describe, expect, it } from "vitest";
import {
  audioOptionFolderName,
  audioOptionLabel,
  bandIndexOf,
  CTCSS_TONES,
  DCS_CODES,
  displayTgid,
  formatAudioOption,
  formatDegrees,
  formatNac,
  formatRange,
  formatSubCode,
  formatTgid,
  formatTgidFile,
  FREQUENCY_BANDS,
  hzToMhzShort,
  hzToMhzText,
  isValidFrequency,
  isValidLocation,
  normalizeCtcss,
  normalizeDcs,
  parseAudioOption,
  parseCoordinate,
  parseHzField,
  parseMhz,
  parseNac,
  parseSubCode,
  parseTgid,
  parseTgidFile,
  toDms,
  type SystemType,
} from "../src/index.js";

describe("frequency (FS2 p.6, p.28)", () => {
  it("formats and parses MHz and Hz", () => {
    expect(hzToMhzText(851012500)).toBe("851.012500");
    expect(hzToMhzShort(851012500)).toBe("851.0125");
    expect(hzToMhzShort(154000000)).toBe("154.000");
    expect(parseMhz("154.0125")).toBe(154012500);
    expect(parseMhz("154012500")).toBe(154012500);
    expect(parseMhz("abc")).toBeNull();
    expect(parseMhz("")).toBeNull();
    expect(parseHzField("")).toBe(0);
    expect(parseHzField("x")).toBe(0);
    expect(parseHzField("851012500")).toBe(851012500);
  });

  it("knows the 31 bands and the gaps between them", () => {
    expect(FREQUENCY_BANDS).toHaveLength(31);
    expect(isValidFrequency(154012500)).toBe(true);
    expect(isValidFrequency(600000000)).toBe(false);
    expect(isValidFrequency(835000000)).toBe(false);
    expect(isValidFrequency(0)).toBe(false);
    expect(isValidFrequency(0, true)).toBe(true);
    expect(isValidFrequency(154012500.5)).toBe(false);
    expect(bandIndexOf(25000000)).toBe(0);
    expect(bandIndexOf(1300000000)).toBe(30);
  });
});

describe("audio option (FS2 p.54-55)", () => {
  it("has the 50 CTCSS tones and 112 DCS codes", () => {
    expect(CTCSS_TONES).toHaveLength(50);
    expect(DCS_CODES).toHaveLength(112);
    expect(normalizeCtcss(156.7)).toBe("156.7");
    expect(normalizeCtcss("100")).toBe("100.0");
    expect(normalizeCtcss(101)).toBeNull();
    expect(normalizeDcs(23)).toBe("023");
    expect(normalizeDcs("024")).toBeNull();
  });

  it.each(["", "TONE=C100.0", "TONE=D023", "TONE=C127.3,L/O", "TONE=D754,L/O", "TONE=Srch", "NAC=1F3", "NAC=Srch", "ColorCode=15", "RAN=63", "Area=1", "CommonId=255"])(
    "%j round-trips",
    (s) => {
      expect(formatAudioOption(parseAudioOption(s))).toBe(s);
    },
  );

  it("reads lock-out, drops a NAC's leading zeros, and keeps what it does not know", () => {
    expect(parseAudioOption("TONE=C127.3,L/O")).toEqual({ kind: "ctcss", tone: "127.3", lockout: true });
    expect(formatAudioOption(parseAudioOption("NAC=0F3"))).toBe("NAC=F3");
    expect(parseAudioOption("ColorCode=16")).toEqual({ kind: "raw", text: "ColorCode=16" });
    expect(parseAudioOption("CommonId=0").kind).toBe("raw");
    expect(parseAudioOption("weird").kind).toBe("raw");
  });

  it("labels and names discovery folders (FS2 p.4)", () => {
    expect(audioOptionLabel(parseAudioOption("TONE=C100.0"))).toBe("CTCSS 100.0 Hz");
    expect(audioOptionLabel(parseAudioOption(""))).toBe("All");
    expect(audioOptionFolderName(parseAudioOption("TONE=C100.0"))).toBe("C100.0");
    expect(audioOptionFolderName(parseAudioOption("TONE=D023"))).toBe("D023");
    expect(audioOptionFolderName(parseAudioOption("NAC=FF"))).toBe("NFF");
    expect(audioOptionFolderName(parseAudioOption("CommonId=7"))).toBe("CommonID7");
    expect(audioOptionFolderName(parseAudioOption(""))).toBe("None");
  });

  it("reads T-Freq color codes, RAN and area (FS2 p.17) and site NACs (FS2 p.13)", () => {
    for (const s of ["Srch", "0", "15", "RAN=63", "Area=1"]) expect(formatSubCode(parseSubCode(s))).toBe(s);
    expect(parseSubCode("16").kind).toBe("raw");
    expect(parseNac("3A1")).toEqual({ search: false, nac: 0x3a1 });
    expect(parseNac("Srch")).toEqual({ search: true });
    expect(parseNac("1000")).toBeNull();
    expect(formatNac(0x3a1)).toBe("3A1");
  });
});

describe("TGID (FS2 p.7-8)", () => {
  const cases: [SystemType, string][] = [
    ["P25Standard", "110"],
    ["P25Standard", "65535"],
    ["P25Standard", "i16777215"],
    ["MotoTrbo", "16777215"],
    ["DmrOneFrequency", "42"],
    ["Motorola", "32784"],
    ["Motorola", "i100"],
    ["Motorola", "100-01"],
    ["Motorola", "1-"],
    ["Nxdn", "0"],
    ["Nxdn", "65535"],
    ["NxdnOneFrequency", "i7"],
    ["Edacs", "01-023"],
    ["Edacs", "15-157"],
    ["Edacs", "01----"],
    ["Edacs", "01-02-"],
    ["Edacs", "4096"],
    ["Edacs", "i1048575"],
    ["Ltr", "1-05-123"],
    ["Ltr", "0-20----"],
  ];
  it.each(cases)("%s %s round-trips through the file form", (type, text) => {
    const tg = parseTgidFile(text, type);
    expect(tg, text).not.toBeNull();
    if (tg) expect(formatTgidFile(tg, type)).toBe(text);
  });

  it.each([
    ["P25Standard", "0"],
    ["P25Standard", "65536"],
    ["P25Standard", "i16777216"],
    ["MotoTrbo", "16777216"],
    ["Motorola", "65536"],
    ["Nxdn", "65536"],
    ["Nxdn", "1-5"],
    ["Edacs", "00-000"],
    ["Edacs", "16-000"],
    ["Edacs", "01-028"],
    ["Edacs", "01-02"],
    ["Edacs", "i1048576"],
    ["Ltr", "2-05-001"],
    ["Ltr", "0-21-001"],
    ["Ltr", "0-05-255"],
    ["P25Standard", ""],
    ["Conventional", "1"],
  ] as [SystemType, string][])("%s %j is refused", (type, text) => {
    expect(parseTgidFile(text, type)).toBeNull();
  });

  it("formats and reads the display forms", () => {
    expect(formatTgid({ dec: 4096, partial: 0, iCall: false }, "P25Standard", { hex: true })).toBe("1000h");
    expect(formatTgid({ dec: 32784, partial: 0, iCall: false }, "Motorola", { hex: true })).toBe("801h");
    expect(parseTgid("801h", "Motorola", { hex: true })).toEqual({ dec: 32784, partial: 0, iCall: false });
    expect(formatTgid({ dec: 2048 + 5, partial: 0, iCall: false }, "Nxdn", { nxdnIdas: true })).toBe("1-5");
    expect(parseTgid("1-5", "Nxdn", { nxdnIdas: true })).toEqual({ dec: 2053, partial: 0, iCall: false });
    expect(formatTgid({ dec: (1 << 7) + (2 << 3) + 3, partial: 0, iCall: false }, "Edacs", { edacsDecimal: true })).toBe("147");
    expect(displayTgid("01-023", "Edacs", { edacsDecimal: true })).toBe("147");
    expect(displayTgid("not an id", "P25Standard", { hex: true })).toBe("not an id");
  });
});

describe("coordinates (FS2 p.7, p.13, p.22)", () => {
  it("writes six decimals and a one-decimal range", () => {
    expect(formatDegrees(45.5)).toBe("45.500000");
    expect(formatRange(2.25)).toBe("2.3");
  });

  it("shows and reads DMS", () => {
    expect(toDms(41.05315)).toBe("41 03'11.34");
    expect(toDms(-73.53683)).toBe("-73 32'12.59");
    expect(toDms(10)).toBe("10 00'00.00");
    expect(parseCoordinate("41 03'11.34", true)).toBeCloseTo(41.05315, 4);
    expect(parseCoordinate("-73 32 12.59", false)).toBeCloseTo(-73.53683, 4);
    expect(parseCoordinate("-73.5", false)).toBe(-73.5);
    expect(parseCoordinate("95", true)).toBeNull();
    expect(parseCoordinate("45 60 0", true)).toBeNull();
    expect(parseCoordinate("", true)).toBeNull();
  });

  it("treats 0, 0 as no location", () => {
    expect(isValidLocation(0, 0)).toBe(false);
    expect(isValidLocation(45.5, -100.25)).toBe(true);
    expect(isValidLocation(91, 0)).toBe(false);
  });
});
