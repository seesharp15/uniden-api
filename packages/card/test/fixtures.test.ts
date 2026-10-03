import { describe, expect, it } from "vitest";
import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fixtureCard as buildFixtureCard } from "../scripts/fixture-data.js";
import { firstInvalidCardChar, hasHeaderLines, parseTabDocument, serializeTabDocument } from "../src/index.js";
import { FIXTURES, fixtureFiles } from "./helpers.js";

/** Every committed fixture must be exactly what scripts/fixture-data.ts builds, so no real card file can slip in. */
describe("the committed fixtures are the generated ones", () => {
  it("has the same files with the same bytes", () => {
    const built = buildFixtureCard();
    const committed = fixtureFiles();
    expect(Object.keys(committed).sort()).toEqual(Object.keys(built).sort());
    for (const [path, text] of Object.entries(built)) expect(committed[path], path).toBe(text);
  });

  it("holds nothing but the generated card", () => {
    const all = (dir: string): string[] => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? all(join(dir, n)) : [relative(FIXTURES, join(dir, n))]));
    for (const f of all(FIXTURES)) {
      expect(f.startsWith("card/BCDx36HP/") || f.startsWith("card\\BCDx36HP\\"), f).toBe(true);
      expect(f.endsWith(".txt"), f).toBe(true);
    }
  });

  it("names no real US state, and carries no long digit runs", () => {
    const banned =
      /\b(Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming)\b/;
    for (const [path, text] of Object.entries(fixtureFiles())) {
      expect(text, path).not.toMatch(banned);
      expect(text, path).not.toMatch(/\d{11,}/);
    }
  });

  it("is ASCII with CR LF line endings, starts with the header lines, and round-trips byte for byte", () => {
    for (const [path, text] of Object.entries(fixtureFiles())) {
      expect(firstInvalidCardChar(text), path).toBe(-1);
      expect(text.replace(/\r\n/g, ""), path).not.toMatch(/[\r\n]/);
      expect(hasHeaderLines(text), path).toBe(true);
      expect(serializeTabDocument(parseTabDocument(text)), path).toBe(text);
    }
  });
});
