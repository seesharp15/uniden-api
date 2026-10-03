import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FrameDecoder, ScanContext, encodeLatin1, isParked, movedFrom, readScanState, readSnapshot, type Frame } from "../src/core/index.js";
import { SCAN_RULES, SENTINELS } from "../src/data/index.js";

interface Vectors {
  cases: { name: string; anchor: string; before?: string; frame: string; expect: Record<string, unknown> }[];
}
const vectors = JSON.parse(readFileSync(new URL("../fixtures/vectors/scan-state.json", import.meta.url), "utf8")) as Vectors;

function frameOf(text: string): Frame {
  const r = new FrameDecoder().feed(encodeLatin1(text));
  const f = r.frames[0];
  if (!f || r.frames.length !== 1 || r.errors.length) throw new Error(`vector did not decode to one frame: ${text.slice(0, 40)}`);
  return f;
}

describe("scan-state vectors (hardware anchored)", () => {
  for (const c of vectors.cases) {
    it(c.name, () => {
      const context = new ScanContext(SCAN_RULES);
      if (c.before) context.read(readSnapshot(frameOf(c.before), SENTINELS));
      const state = context.read(readSnapshot(frameOf(c.frame), SENTINELS));
      for (const [key, want] of Object.entries(c.expect)) {
        const got = (state as unknown as Record<string, unknown>)[key];
        if (key === "holds") expect(got, key).toMatchObject(want as Record<string, unknown>);
        else if (key === "stale") expect([...(got as string[])].sort(), `${key} (${c.anchor})`).toEqual([...(want as string[])].sort());
        else expect(got, `${key} (${c.anchor})`).toEqual(want);
      }
    });
  }
});

describe("scan-state rules", () => {
  const scanning = frameOf(
    'GSI,<XML>,\r<ScannerInfo Mode="Scan Mode" V_Screen="conventional_scan"><MonitorList Name="Demo" Index="1" DB_Counter="4"/><System Name="Sys" Index="10" Hold="Off"/><Department Name="Dept" Index="20" Hold="Off"/><ConvFrequency Name="Chan" Index="30" Freq="154.4150MHz" Hold="Off"/><Property F="Off" Rssi="-999" Sig="3" Rec="Off"/></ScannerInfo>\r',
  );
  it("replaces the RSSI sentinel with display text, in the XML itself", () => {
    const snap = readSnapshot(scanning, SENTINELS);
    expect(snap.properties.Rssi).toBe("--");
    expect(snap.root.children.find((c) => c.tag === "Property")?.attributes.Rssi).toBe("--");
    const state = readScanState(snap, SCAN_RULES);
    expect(state.rssi).toEqual({ dbm: null, text: "--" });
    expect(state.signal).toBe(3);
    expect(state.scanning).toBe(true);
    expect(state.frequency).toBe("154.4150MHz");
  });
  it("a channel hold renames the mode and parks the radio; a system hold does not park it", () => {
    const channelHold = frameOf('GSI,<XML>,\r<ScannerInfo Mode="Trunk Scan Hold" V_Screen="trunk_scan"><System Name="Sys" Index="10" Hold="Off"/><TGID Name="Tac" Index="31" Hold="On"/><Property F="Off"/></ScannerInfo>\r');
    const s1 = readScanState(readSnapshot(channelHold), SCAN_RULES);
    expect(s1.state).toBe("holding");
    expect(s1.reason).toBe("Holding channel Tac");
    expect(isParked(s1)).toBe(true);
    const systemHold = frameOf('GSI,<XML>,\r<ScannerInfo Mode="Scan Mode" V_Screen="conventional_scan"><System Name="Sys" Index="10" Hold="On"/><Property F="Off"/></ScannerInfo>\r');
    const s2 = readScanState(readSnapshot(systemHold), SCAN_RULES);
    expect(s2.state).toBe("holding");
    expect(s2.holds.system).toBe(true);
    expect(isParked(s2)).toBe(false);
    expect(movedFrom(s1, s2)).toBe(true);
  });
  it("an unknown mode is never read as scanning", () => {
    const odd = frameOf('GSI,<XML>,\r<ScannerInfo Mode="Something New" V_Screen="who_knows"><Property F="Off"/></ScannerInfo>\r');
    const s = readScanState(readSnapshot(odd), SCAN_RULES);
    expect(s.state).toBe("unknown");
    expect(s.scanning).toBe(false);
    expect(s.reason).toContain("Something New");
  });
  it("carried names are dropped when the database generation changes", () => {
    const context = new ScanContext(SCAN_RULES);
    context.read(readSnapshot(scanning, SENTINELS));
    const menu = frameOf('GSI,<XML>,\r<ScannerInfo Mode="Menu tree" V_Screen="menu_selection"><Property F="Off"/></ScannerInfo>\r');
    const inMenu = context.read(readSnapshot(menu, SENTINELS));
    expect(inMenu.in_menu).toBe(true);
    expect(inMenu.system).toBe("Sys");
    expect(inMenu.stale).toEqual(["favorites_list", "system", "department"]);
    const newGeneration = frameOf('GSI,<XML>,\r<ScannerInfo Mode="Scan Mode" V_Screen="conventional_scan"><MonitorList Name="Other" Index="2" DB_Counter="5"/><Property F="Off"/></ScannerInfo>\r');
    const after = context.read(readSnapshot(newGeneration, SENTINELS));
    expect(after.favorites_list).toBe("Other");
    expect(after.system).toBeNull();
    expect(after.stale).toEqual([]);
  });
});
