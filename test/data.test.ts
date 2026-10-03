import { describe, expect, it } from "vitest";
import { COMMANDS, COMMANDS_FILE, commandByName, commandsForModel, isDenied } from "../src/data/index.js";

describe("the data package", () => {
  it("holds every command exactly once, sorted by wire name", () => {
    expect(COMMANDS.length).toBe(COMMANDS_FILE.count);
    const names = COMMANDS.map((c) => c.name);
    expect(new Set(names).size).toBe(names.length);
    // Code-point order on the upper-cased name, then on the name: the same rule the generator uses.
    const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
    const sorted = [...names].sort((a, b) => cmp(a.toUpperCase(), b.toUpperCase()) || cmp(a, b));
    expect(names).toEqual(sorted);
  });

  it("every record has at least one form, a source, and a model entry", () => {
    for (const c of COMMANDS) {
      expect(c.forms.length, c.name).toBeGreaterThan(0);
      expect(c.sources.length, c.name).toBeGreaterThan(0);
      expect(Object.keys(c.models).length, c.name).toBeGreaterThan(0);
    }
  });

  it("a hazardous form always puts the command on the deny list", () => {
    for (const c of COMMANDS) {
      if (c.forms.some((f) => f.effect === "hazardous")) expect(c.denylist, c.name).toBe(true);
      // The reverse does not hold: a command can be denied for what it does to the link (no reply,
      // a mode with no exit) while every form of it reads as harmless on paper.
    }
  });

  it("the documented SDS set is present and looks right", () => {
    const documented = COMMANDS.filter((c) => c.protocol === "remote" && c.status === "documented");
    expect(documented.length).toBe(36);
    expect(commandByName("VOL")?.title).toBeTruthy();
    expect(commandByName("vol")).toBeUndefined();
    expect(isDenied("PRG")).toBe(true);
    expect(isDenied("MDL")).toBe(false);
    expect(commandsForModel("SDS100").map((c) => c.name)).toContain("GSI");
  });

  it("carries no serial number and no owner list name", () => {
    const text = JSON.stringify(COMMANDS_FILE);
    expect(text).not.toMatch(/\b\d{14}\b/);
    expect(text).not.toMatch(/\bct\.[A-Za-z]/);
  });
});
