import { describe, expect, it } from "vitest";
import {
  bytesToLatin1,
  firstInvalidCardChar,
  hasHeaderLines,
  headerRecords,
  idCell,
  idValue,
  isPrintableAscii,
  isValidName,
  joinLines,
  latin1ToBytes,
  newTabDocument,
  parseTabDocument,
  readHeader,
  serializeTabDocument,
  splitHeader,
  splitLines,
  toFileSafeName,
  toScannerName,
} from "../src/index.js";

describe("lines", () => {
  it.each([
    ["CR LF with a final line ending", "A\tx\r\nB\r\n"],
    ["CR LF without one", "A\tx\r\nB"],
    ["LF only", "A\nB\n"],
    ["a single line ending", "\r\n"],
    ["empty", ""],
    ["empty fields and trailing tabs", "A\t\t\tB\t\r\nC\t\r\n"],
  ])("%s round-trips byte for byte", (_name, text) => {
    const { lines, eol, trailingNewline } = splitLines(text);
    expect(joinLines(lines, eol, trailingNewline)).toBe(text);
    expect(serializeTabDocument(parseTabDocument(text))).toBe(text);
  });

  it("keeps empty fields, and writes CR LF for a new document", () => {
    const doc = parseTabDocument("Site\t\t\tName\tOff\r\n");
    expect(doc.records[0]).toEqual({ tag: "Site", fields: ["", "", "Name", "Off"] });
    expect(serializeTabDocument(newTabDocument([{ tag: "A", fields: [] }, { tag: "B", fields: ["1"] }]))).toBe("A\r\nB\t1\r\n");
  });
});

describe("the header lines (FS2 p.10)", () => {
  it("writes TargetModel BCDx36HP and FormatVersion 1.00", () => {
    const text = serializeTabDocument(newTabDocument(headerRecords()));
    expect(text).toBe("TargetModel\tBCDx36HP\r\nFormatVersion\t1.00\r\n");
    expect(hasHeaderLines(text)).toBe(true);
    expect(hasHeaderLines("FormatVersion\t1.00\r\nTargetModel\tBCDx36HP\r\n")).toBe(false);
  });

  it("reads and splits them off", () => {
    const doc = parseTabDocument("TargetModel\tBCDx36HP\r\nFormatVersion\t1.00\r\nScanner\tSDS100\r\n");
    expect(readHeader(doc)).toEqual({ targetModel: "BCDx36HP", formatVersion: "1.00" });
    const { header, body } = splitHeader(doc);
    expect(header.map((r) => r.tag)).toEqual(["TargetModel", "FormatVersion"]);
    expect(body.map((r) => r.tag)).toEqual(["Scanner"]);
    expect(readHeader(parseTabDocument("Scanner\tSDS100\r\n"))).toEqual({ targetModel: undefined, formatVersion: undefined });
  });
});

describe("ASCII and names (FS2 p.5-6)", () => {
  it("allows printable ASCII, TAB, CR and LF in a file, and nothing else", () => {
    expect(firstInvalidCardChar("A\tb ~\r\n")).toBe(-1);
    expect(firstInvalidCardChar("café")).toBe(3);
    expect(firstInvalidCardChar("a\u0000")).toBe(1);
  });

  it("checks names: 0x20-0x7E, at most 64 characters", () => {
    expect(isPrintableAscii("ok ~")).toBe(true);
    expect(isPrintableAscii("bad\t")).toBe(false);
    expect(isValidName("x".repeat(64))).toBe(true);
    expect(isValidName("x".repeat(65))).toBe(false);
  });

  it("turns any text into a scanner name", () => {
    expect(toScannerName("Pine – Fire “Dispatch” é")).toBe('Pine - Fire "Dispatch" e');
    expect(toScannerName("x".repeat(80))).toHaveLength(64);
  });

  it("builds file-safe names the way the scanner does", () => {
    expect(toFileSafeName('A/B:C*D?"E<F>G|H\\I')).toBe("A_B_C_D__E_F_G_H_I");
    expect(toFileSafeName("y".repeat(70))).toHaveLength(64);
  });

  it("carries every byte through Latin-1 unchanged", () => {
    const bytes = Uint8Array.from({ length: 256 }, (_, i) => i);
    expect(latin1ToBytes(bytesToLatin1(bytes))).toEqual(bytes);
  });

  it("reads and writes xxId=nn cells (FS2 p.6)", () => {
    expect(idValue("StateId=6")).toBe(6);
    expect(idValue("12")).toBe(12);
    expect(idValue("")).toBe(0);
    expect(idValue("TrunkId=x")).toBe(0);
    expect(idCell("SiteId", 3)).toBe("SiteId=3");
  });
});
