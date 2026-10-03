import { describe, expect, it } from "vitest";
import { createEmulator } from "../src/emulator/index.js";
import { gsiSystemType, readCardFolder, scenarioFromFiles } from "../scripts/scenario-from-card.mjs";

const FIXTURE = new URL("../packages/card/fixtures/card/BCDx36HP/", import.meta.url).pathname;

describe("a scenario built from a card", () => {
  it("reads the fixture card into lists, systems, departments and channels the emulator can scan", () => {
    const files = readCardFolder(FIXTURE);
    expect(files.flist).toBeTruthy();
    const { scenario, listsSkipped } = scenarioFromFiles(files);
    expect(listsSkipped).toBe(0);
    expect(scenario.version).toBe(1);
    expect(scenario.lists.length).toBeGreaterThan(0);
    for (const list of scenario.lists) {
      expect(list.name.length).toBeGreaterThan(0);
      for (const system of list.systems) {
        expect(["Conventional", "P25 Trunk", "Motorola", "EDACS", "LTR", "DMR", "NXDN"]).toContain(system.type);
        if (system.type !== "Conventional") expect(system.sites?.length ?? 0).toBeGreaterThan(0);
        for (const d of system.departments) for (const c of d.channels) expect(system.type === "Conventional" ? c.frequency : c.tgid).toBeTruthy();
      }
    }
    const emu = createEmulator({ scenario, timing: { gsiLagMs: 0 } });
    expect(emu.radio.reply("GLT,FL")).toContain(`<FL Index="0" Name="${scenario.lists[0]?.name ?? ""}"`);
    expect(emu.radio.reply("MDL")).toBe("MDL,SDS100");
    emu.stop();
  });

  it("scrubs every name on request and maps the file's system types to what GSI prints", () => {
    const files = readCardFolder(FIXTURE);
    const { scenario } = scenarioFromFiles(files, { scrub: true });
    expect(scenario.origin).toBe("synthetic");
    expect(scenario.lists.map((l) => l.name)).toEqual(scenario.lists.map((_, i) => `List ${i + 1}`));
    expect(JSON.stringify(scenario)).not.toMatch(/Lakeside|Hilltop/);
    expect(gsiSystemType("P25Standard")).toBe("P25 Trunk");
    expect(gsiSystemType("MotoTrbo")).toBe("DMR");
    expect(gsiSystemType("DmrOneFrequency")).toBe("DMR");
    expect(gsiSystemType("Ltr")).toBe("LTR");
    expect(gsiSystemType("Conventional")).toBe("Conventional");
  });
});
