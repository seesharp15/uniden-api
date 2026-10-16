import { afterEach, describe, expect, it } from "vitest";
import { Connection, FrameDecoder, Scanner, applyHold, classifierFrom, encodeLatin1, monitorLists, parseDisplay, readScanState, resumeScan, setListMonitor, type ScannerData } from "../src/core/index.js";
import { COMMANDS, ENUMS, MODEL_RECORDS, SCAN_RULES, SENTINELS } from "../src/data/index.js";
import { SYNTHETIC_SCENARIO, createEmulator, recordScenario, type Timers } from "../src/emulator/index.js";

const data: ScannerData = { commands: COMMANDS, enums: ENUMS, scanRules: SCAN_RULES, sentinels: SENTINELS, models: MODEL_RECORDS };

/** Fake time: a clock and timers that advance only when told. */
function fakeTime() {
  let now = 1_700_000_000_000;
  const queue: { at: number; fn: () => void; id: number }[] = [];
  let next = 1;
  const timers: Timers = {
    setTimeout: (fn, ms) => {
      const id = next++;
      queue.push({ at: now + ms, fn, id });
      return id;
    },
    clearTimeout: (h) => {
      const at = queue.findIndex((q) => q.id === h);
      if (at >= 0) queue.splice(at, 1);
    },
  };
  const advance = (ms: number) => {
    const until = now + ms;
    for (;;) {
      queue.sort((a, b) => a.at - b.at);
      const first = queue[0];
      if (!first || first.at > until) break;
      queue.shift();
      now = first.at;
      first.fn();
    }
    now = until;
  };
  return { clock: () => now, timers, advance };
}

const open: Connection[] = [];
afterEach(async () => {
  for (const c of open.splice(0)) await c.close();
});

async function connect(options: Parameters<typeof createEmulator>[0] = {}) {
  const emu = createEmulator({ timing: { gsiLagMs: 0, msiLagMs: 0, listLoadMs: 0 }, replyDelayMs: 0, ...options });
  const conn = new Connection(emu.port, { timeout: 500, classifier: classifierFrom(COMMANDS) });
  await conn.open();
  open.push(conn);
  return { emu, conn, s: new Scanner(conn, data, { model: "SDS100" }) };
}

const frameOf = (text: string) => {
  const f = new FrameDecoder().feed(encodeLatin1(text.endsWith("\r") ? text : text + "\r")).frames[0];
  if (!f) throw new Error("no frame");
  return f;
};

describe("the emulated SDS100, through the real library", () => {
  it("identifies itself and answers the levels", async () => {
    const { s } = await connect();
    expect(await s.identity()).toEqual({ model: "SDS100", firmware: "Version 1.23.15" });
    expect(await s.level("VOL")).toBe(5);
    await s.setLevel("VOL", 7);
    expect(await s.level("VOL")).toBe(7);
  });

  it("renders a scanning screen the display parser reads as 17 lines with three large ones", async () => {
    const { s } = await connect();
    const d = await s.display();
    expect(d.lines).toHaveLength(17);
    expect(d.lines.filter((l) => l.large)).toHaveLength(3);
    expect(d.form).toBe("00001010100000000");
    expect(d.lines[1]?.text.startsWith("F0:")).toBe(true);
    expect(d.lines[2]?.text).toContain("VOL: 5 SQL: 5");
    expect(d.lines[16]?.style).toBe("********* ********** *********");
    expect(d.tail).toEqual(["0", "1", "0", "0", "", "", "0", "OFF", "3"]);
  });

  it("GSI folds to scanning, with the radio's element order and the unnamed sentinel", async () => {
    const { s } = await connect();
    const snap = await s.snapshot();
    const state = readScanState(snap, SCAN_RULES);
    expect(state.scanning).toBe(true);
    expect(state.mode).toBe("Trunk Scan");
    expect(state.favorites_list).toBe("Demo County");
    expect(state.system).toBe("Demo Trunk");
    const tags = snap.root.children.map((c) => c.tag);
    expect(tags.slice(0, 2)).toEqual(["MonitorList", "System"]);
    expect(tags).toContain("Property");
    expect(tags[tags.length - 1]).toBe("ViewDescription");
    expect(snap.properties.Rssi).toBe("--");
  });

  it("answers OK to a value it does not range-check, bare ERR to an unknown name, NG where the real one does", async () => {
    const { emu } = await connect();
    expect(emu.radio.reply("VOL,99")).toBe("VOL,OK");
    expect(emu.radio.volume).toBe(15);
    expect(emu.radio.reply("VOL,fdsjfkdls,fd")).toBe("ERR");
    expect(emu.radio.reply("ZZZ")).toBe("ERR");
    expect(emu.radio.reply("MNU,NOPE,")).toBe("MNU,OK");
    expect(emu.radio.reply("FQK")).toBe("FQK,NG");
    expect(emu.radio.reply("SVC")).toBe("SVC,ERR"); // measured: SVC,ERR inside any menu
    expect(emu.radio.reply("QSH,1544150")).toBe("QSH,NG");
    emu.radio.reply("MSB,,RETURN_PREVOUS_MODE");
    expect(emu.radio.reply("QSH,1544150")).toBe("QSH,OK");
  });

  it("a 257-byte line wedges the link until the port reopens; 258 answers ERR", async () => {
    const { emu } = await connect();
    const pad = (n: number) => "VOL," + "x".repeat(n - 5);
    expect(emu.radio.reply(pad(256))).toBe("VOL,OK");
    expect(emu.radio.reply(pad(258))).toBe("ERR");
    expect(emu.radio.reply(pad(257))).toBeNull();
    expect(emu.radio.reply("MDL")).toBeNull();
    await emu.port.close();
    await emu.port.open();
    expect(emu.radio.reply("MDL")).toBe("MDL,SDS100");
  });

  it("MSI outside a menu is the TypeError document; in a menu it lists the level with the cursor", async () => {
    const { s, emu } = await connect();
    const outside = await s.menu();
    expect(outside?.attributes.MenuType).toBe("TypeError");
    await s.openMenu("TOP");
    const top = await s.menu();
    expect(top?.attributes.MenuType).toBe("TypeSelect");
    expect(top?.attributes.Value).toBe("Set Scan Selection");
    const names = top?.children.filter((c) => c.tag === "MenuItem").map((c) => c.attributes.Name);
    expect(names).toContain("Settings");
    expect(names).not.toContain("Analyze"); // hidden from MSI, on the screen
    const screen = parseDisplay(frameOf(emu.radio.sts()));
    expect(screen.lines[0]?.text.trim()).toBe("--- M E N U ---");
    expect(screen.lines[1]?.style).toBe("*".repeat(24));
    expect(screen.lines.map((l) => l.text.trim())).toContain("Analyze");
  });

  it("the knob moves and wraps; E enters; Menu goes up with the cursor kept; soft key 1 leaves", async () => {
    const { s, emu } = await connect();
    await s.openMenu("TOP");
    const count = emu.radio.menu.level?.entries.length ?? 0;
    await s.press("<");
    expect(emu.radio.menu.level?.cursor).toBe(count - 1);
    await s.press(">");
    expect(emu.radio.menu.level?.cursor).toBe(0);
    await s.press(">");
    await s.press(">");
    await s.press("E"); // into the third entry
    expect(emu.radio.menu.depth).toBe(2);
    await s.press("M");
    expect(emu.radio.menu.depth).toBe(1);
    expect(emu.radio.menu.level?.cursor).toBe(2);
    await s.press("A");
    expect(emu.radio.menu.open).toBe(false);
    expect((await s.state()).scanning).toBe(true);
  });

  it("a value list opens on the current setting, remembers a choice, and MSV takes text in a number entry", async () => {
    const { emu } = await connect();
    const r = emu.radio;
    r.reply("MNU,SRCH_OPT,");
    const level = r.menu.level;
    const delay = level?.entries.findIndex((e) => e.name === "Set Delay Time") ?? -1;
    expect(delay).toBeGreaterThanOrEqual(0);
    r.reply(`MSV,,${delay}`);
    expect(r.menu.level?.node.type).toBe("value-list");
    expect(r.menu.current()?.name).toBe("2 sec");
    r.reply("KEY,>,P");
    r.reply("KEY,E,P");
    expect(r.menu.level?.node.name).toBe("Srch/CloCall Opt");
    r.reply(`MSV,,${delay}`);
    expect(r.menu.current()?.name).toBe("3 sec");
    r.reply("MSB,,RETURN_PREVOUS_MODE");
    expect(r.menu.open).toBe(false);
  });

  it("Set Date asks the year, then the month, then the day, and returns to Set Clock", async () => {
    const { emu } = await connect();
    const r = emu.radio;
    r.reply("MNU,TOP,");
    const settings = r.menu.level?.entries.find((e) => e.name === "Settings")?.index ?? -1;
    r.reply(`MSV,,${settings}`);
    const clock = r.menu.level?.entries.find((e) => e.name === "Set Clock")?.index ?? -1;
    r.reply(`MSV,,${clock}`);
    const date = r.menu.level?.entries.find((e) => e.name === "Set Date")?.index ?? -1;
    r.reply(`MSV,,${date}`);
    expect(r.reply("MSI")).toContain('Name="Set Year"');
    expect(r.reply("MSI")).toContain('AddedInformation="(2018 - 2099)"');
    r.reply("MSV,,2026");
    expect(r.reply("MSI")).toContain('Name="Set Month"');
    r.reply("MSV,,10");
    expect(r.reply("MSI")).toContain('Name="Set Day"');
    r.reply("MSV,,3");
    expect(r.reply("MSI")).toContain('Name="Set Clock"');
    expect(r.settings.get("Menu > Settings > Set Clock > Set Date")).toBe("2026");
    r.reply("MSB,,RETURN_PREVOUS_MODE");
  });

  it("holds engage and release through the real routine, with popups that swallow the next key", async () => {
    const { s, emu } = await connect({ timing: { gsiLagMs: 0, msiLagMs: 0, listLoadMs: 0, popupMs: 50 } });
    const on = await applyHold(s, "system", true, { timeout: 500 });
    expect(on).toMatchObject({ confirmed: true, observed: true });
    expect(emu.radio.holds.system).toBe(true);
    expect(emu.radio.popup).toBeNull(); // only a site hold flashes a popup
    const off = await applyHold(s, "system", false, { timeout: 500 });
    expect(off.confirmed).toBe(true);
    expect(emu.radio.holds.system).toBe(false);
  });

  it("popups, Func and the knob follow the measured timings on fake time", () => {
    const t = fakeTime();
    const emu = createEmulator({ clock: t.clock, timers: t.timers, timing: { gsiLagMs: 0, msiLagMs: 0 } });
    const r = emu.radio;
    r.reply("KEY,F,P");
    expect(r.func).toBe(true);
    t.advance(3999);
    expect(r.func).toBe(true);
    t.advance(2);
    expect(r.func).toBe(false);
    r.reply("KEY,A,P");
    expect(r.popup).toBeNull(); // a system hold has no popup, only its row highlighted
    expect(r.holds.system).toBe(true);
    r.reply("KEY,A,P");
    r.reply("KEY,F,P");
    r.reply("KEY,B,P"); // Func, Site: the one hold that flashes a popup
    expect(r.popup?.[0]).toBe("Site Hold On");
    expect(emu.screen()).toBe("popup");
    r.reply("KEY,B,P"); // swallowed by the popup
    expect(r.holds.site).toBe(true);
    t.advance(2001);
    expect(r.popup).toBeNull();
    r.reply("KEY,^,P");
    expect(r.knob).toBe("volume");
    const d = parseDisplay(frameOf(r.sts()));
    expect(d.lines[15]?.text).toMatch(/^VOLUME LEVEL\s+5\s+BATT/);
    expect(d.lines[16]?.text.slice(0, 15)).toBe("\x01".repeat(5) + "\x18".repeat(9) + "\x19");
    r.reply("KEY,>,P");
    expect(r.volume).toBe(6);
    t.advance(10_001);
    expect(r.knob).toBeNull();
    emu.stop();
  });

  it("GSI matches the owner's captured document: element order, NAC Search, and SITE HOLD in InfoArea1", () => {
    const emu = createEmulator({ timing: { gsiLagMs: 0 } });
    const r = emu.radio;
    r.reply("KEY,F,P");
    r.reply("KEY,B,P"); // Func + B: site hold
    r.popup = null;
    const doc = r.gsi().slice(r.gsi().indexOf("<ScannerInfo"));
    const tags = [...doc.matchAll(/<([A-Za-z0-9_]+)/g)].map((m) => m[1]);
    expect(tags).toEqual(["ScannerInfo", "MonitorList", "System", "Department", "TGID", "UnitID", "Site", "SiteFrequency", "DualWatch", "Property", "ViewDescription", "InfoArea1", "OverWrite"]);
    expect(doc).toContain('<SiteFrequency Freq=" 851.012500MHz" IFX="Off" SAS="NAC Search" SAD="NAC 3A4h" />');
    expect(doc).toContain('<Site Name="North Simulcast" Index="200" Avoid="Off" Q_Key="None" Hold="On" Mod="NFM" />');
    expect(doc).toContain('    <InfoArea1 Text="SITE HOLD" />\r    <OverWrite Text="ID Searching..." />');
    expect(doc).toMatch(/<Property F="Off" VOL="5" SQL="5" Sig="\d" Att="Off" Rec="Off" KeyLock="Off" P25Status="\w+" Mute="(?:Un)?[Mm]ute" Backlight="100" A_Led="Off" Dir="Up" Rssi="-?\d+" \/>/);
    emu.stop();
  });

  it("GSI trails the screen by the configured lag", () => {
    const t = fakeTime();
    const emu = createEmulator({ clock: t.clock, timers: t.timers, timing: { gsiLagMs: 1500 } });
    const r = emu.radio;
    expect(r.gsi()).toContain('Hold="Off"');
    r.reply("HLD,SYS,100,");
    expect(r.gsi()).toContain('<System Name="Demo Trunk" Index="100" Avoid="Off" SystemType="P25 Trunk" Q_Key="1" N_Tag="None" Hold="Off"');
    t.advance(1600);
    expect(r.gsi()).toContain('Hold="On"');
    emu.stop();
  });

  it("switching a list silences the radio while it loads, and the library's job survives it", async () => {
    const { s, emu } = await connect({ timing: { listLoadMs: 120, gsiLagMs: 0, msiLagMs: 0 } });
    const before = await monitorLists(s);
    expect(before.map((l) => [l.name, l.enabled])).toEqual([
      ["Full Database", false],
      ["Search with Scan", false],
      ["Demo County", true],
      ["Demo Rail", false],
    ]);
    const rail = before.find((l) => l.name === "Demo Rail")?.index ?? "3";
    const outcome = await setListMonitor(s, rail, true, { timeout: 3000, interval: 50, acknowledge: 40, reconcile: 0 });
    expect(outcome).toMatchObject({ name: "Demo Rail", enabled: true, confirmed: true });
    expect(emu.radio.quickKeys.get("2")).toBe("on");
    expect(s.connection.connected).toBe(true);
  });

  it("resumeScan brings the radio back from a menu and from a hold", async () => {
    const { s, emu } = await connect();
    await s.openMenu("TOP");
    const r1 = await resumeScan(s, { timeout: 2000 });
    expect(r1.steps).toEqual(["exit the menu"]);
    expect(r1.confirmed).toBe(true);
    emu.radio.reply("KEY,C,P");
    emu.radio.popup = null;
    const r2 = await resumeScan(s, { timeout: 2000 });
    expect(r2.steps).toEqual(["release the channel hold"]);
    expect(r2.confirmed).toBe(true);
  });

  it("GLT lists the scenario, paged like the radio, and the snapshot/restore round-trips state", async () => {
    const { s, emu } = await connect();
    const lists = await s.listItems("FL");
    expect(lists.filter((n) => n.tag === "FL").map((n) => n.attributes.Name)).toEqual(["Demo County", "Demo Rail"]);
    const systems = await s.listItems("SYS", 0);
    expect(systems.filter((n) => n.tag === "SYS").map((n) => n.attributes.SystemType)).toEqual(["P25 Trunk", "Conventional"]);
    const saved = emu.radio.snapshot();
    emu.radio.reply("VOL,2");
    emu.radio.restore(saved);
    expect(emu.radio.volume).toBe(5);
    emu.radio.reset();
    expect(emu.radio.menu.open).toBe(false);
  });

  it("the recorder rebuilds a scenario from GLT walks, scrubbed by default, and the result drives a new emulator", async () => {
    const { s } = await connect();
    const scrubbed = await recordScenario(s);
    expect(scrubbed.origin).toBe("recorded");
    expect(scrubbed.lists.map((l) => l.name)).toEqual(["List 1", "List 2"]);
    expect(scrubbed.lists[0]?.systems.map((x) => [x.name, x.type])).toEqual([
      ["System 1", "P25 Trunk"],
      ["System 2", "Conventional"],
    ]);
    expect(scrubbed.lists[0]?.systems[0]?.sites?.map((x) => x.frequencies.length)).toEqual([3, 2]);
    expect(scrubbed.lists[0]?.systems[0]?.departments[0]?.channels.map((c) => c.tgid)).toEqual(["101", "102"]);
    expect(scrubbed.lists[0]?.systems[1]?.departments[0]?.channels[0]).toMatchObject({ name: "Channel 5", frequency: "154.4150", modulation: "NFM" });
    expect(JSON.stringify(scrubbed)).not.toContain("Demo");
    const plain = await recordScenario(s, { scrubNames: false });
    expect(plain.lists.map((l) => l.name)).toEqual(SYNTHETIC_SCENARIO.lists.map((l) => l.name));
    const again = createEmulator({ scenario: scrubbed, timing: { gsiLagMs: 0 } });
    expect(again.radio.reply("GLT,FL")).toContain('<FL Index="0" Name="List 1" Monitor="On" Q_Key="1" N_Tag="None" />');
    again.stop();
  });

  it("a number key while scanning opens Quick Key Navigation; E toggles a monitored list's quick key, as measured", async () => {
    const { emu } = await connect();
    const r = emu.radio;
    // list 2 is not monitored: its quick key cannot turn it on (the manual; FQK reports 0), so E is refused
    r.reply("KEY,2,P");
    expect(emu.screen()).toBe("quick-key-nav");
    expect(r.reply("MSI")).toContain("TypeError");
    r.reply("KEY,E,P");
    expect(emu.screen()).toBe("quick-key-nav");
    r.reply("KEY,M,P");
    // list 1 is monitored: 1, E turns its quick key off and scanning resumes at once, no popup (SDS100-BEHAVIOR.md 3)
    expect(r.reply("FQK")?.split(",")[2]).toBe("2");
    r.reply("KEY,1,P");
    r.reply("KEY,E,P");
    expect(r.quickKeys.get("1")).toBe("off");
    expect(r.reply("FQK")?.split(",")[2]).toBe("1");
    expect(r.popup).toBeNull();
    expect(emu.screen()).not.toBe("quick-key-nav");
  });

  it("PRG enters program mode with no exit but a reopen; the data package says the same", async () => {
    const { emu } = await connect();
    expect(emu.radio.reply("PRG")).toBe("PRG,OK");
    expect(emu.screen()).toBe("program");
    expect(emu.radio.reply("EPG")).toBe("ERR");
    expect(emu.radio.reply("MNU,TOP,")).toBe("MNU,NG");
    expect(emu.radio.reply("VOL")).toBe("VOL,5");
    emu.radio.reset();
    expect(emu.screen()).toBe("scanning");
  });

  it("menu trees from the data package drive every level: the whole tree can be walked read-only", async () => {
    const { emu } = await connect();
    const r = emu.radio;
    let visited = 0;
    const walk = (depth: number) => {
      const level = r.menu.level;
      if (!level || depth > 6) return;
      for (const e of level.entries) {
        if (!e.node.crawlSafe || e.node.type === "action" || e.node.type === "onoff-row") continue;
        const before = r.menu.depth;
        r.menu.chooseIndex(e.index);
        if (r.menu.depth > before) {
          visited++;
          const msi = r.reply("MSI") ?? "";
          expect(msi).toMatch(/MenuType="(TypeSelect|TypeInput|TypeError)"/);
          if (msi.includes("TypeError")) {
            r.reply("KEY,.,P"); // a Press Any Key screen: any key returns to the parent
            continue;
          }
          walk(depth + 1);
          r.reply("MSB,,");
        }
      }
    };
    r.reply("MNU,TOP,");
    walk(0);
    expect(visited).toBeGreaterThan(30);
    r.reply("MSB,,RETURN_PREVOUS_MODE");
    expect(r.menu.open).toBe(false);
  });
});
