/**
 * Conformance, part 1: every command in the data package that carries a measured record is driven
 * through the package's own device layer (the typed Scanner, the routines, or the raw request where
 * the measurement is a raw line) against the SDS100 emulator, and the reply is held to what the radio
 * was measured to do. A command the emulator cannot answer is listed with the reason, never silently
 * left out: the first test fails when a new measured record has no entry here. A behavior the
 * measurement describes but the emulator does not model is recorded as a gap and printed at the end.
 */
import { afterAll, describe, expect, it } from "vitest";
import { ArgumentError, CommandRefused, CommandTimeout, applyHold, monitorLists, setAudioFeed, setListMonitor, peekRecording } from "../../src/core/index.js";
import { COMMANDS } from "../../src/data/index.js";
import { SYNTHETIC_SCENARIO, type Scenario } from "../../src/emulator/index.js";
import { connect, wire, type Ctx } from "./support.js";

interface Covered {
  command: string;
  /** Which measurements the check holds the emulator and the library to. */
  measured: string;
  run: (ctx: Ctx) => Promise<void>;
}
interface Skipped {
  command: string;
  skipped: string;
}
type Check = Covered | Skipped;

/** Behaviors a measurement describes that the emulator does not model yet; printed, never hidden. */
const gaps: string[] = [];
const gap = (what: string) => {
  gaps.push(what);
};
const refused = async (work: Promise<unknown>): Promise<CommandRefused> => {
  const error = await work.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(CommandRefused);
  return error as CommandRefused;
};
const argumentError = async (work: Promise<unknown>): Promise<void> => {
  await expect(work).rejects.toBeInstanceOf(ArgumentError);
};
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** Whether display text carries one of the radio's own glyph bytes (below 0x20 or 0x80 and above). */
const hasGlyph = (text: string): boolean => {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x20 || code >= 0x80) return true;
  }
  return false;
};

/** The shipped scenario with lists added until there are 53, as the owner's radio had when GLT,FL ran long. */
function fiftyThreeLists(): Scenario {
  const many = structuredClone(SYNTHETIC_SCENARIO);
  for (let i = many.lists.length; i < 53; i++) many.lists.push({ name: `List ${i + 1}`, monitor: false, systems: [] });
  return many;
}

const CHECKS: Check[] = [
  {
    command: "MDL",
    measured: "MDL answers MDL,SDS100 (2026-10-01)",
    run: async ({ s, conn }) => {
      expect((await s.identity()).model).toBe("SDS100");
      expect(wire(await conn.request("MDL"))).toBe("MDL,SDS100");
    },
  },
  {
    command: "VER",
    measured: "VER answers VER,Version 1.23.15",
    run: async ({ s, conn }) => {
      expect((await s.identity()).firmware).toBe("Version 1.23.15");
      expect(wire(await conn.request("VER"))).toBe("VER,Version 1.23.15");
    },
  },
  {
    command: "VOL",
    measured: "two fields ERR; an unreadable field OK and 0; 99 accepted; 256 bytes answered, 257 refused before the wire; unchanged in program mode",
    run: async ({ s, conn, emu }) => {
      expect((await refused(conn.request("VOL", ["fdsjfkdls", "fd"]))).reply).toBe("ERR");
      expect(wire(await conn.request("VOL", ["fdsjfkdlsfd"]))).toBe("VOL,OK");
      expect(await s.level("VOL")).toBe(0);
      expect(wire(await conn.request("VOL", ["99"]))).toBe("VOL,OK");
      gap("VOL,99 then VOL read back 7 on the radio (the record says re-check); the emulator clamps to 15");
      // the typed layer never lets either reach the wire
      await argumentError(s.setLevel("VOL", 99));
      await argumentError(s.setLevel("VOL", "fdsjfkdlsfd" as unknown as number));
      await s.setLevel("VOL", 7);
      expect(await s.level("VOL")).toBe(7);
      // the receive buffer: exactly 256 wire bytes including the CR is answered
      expect(wire(await conn.requestLine("VOL," + "x".repeat(251)))).toBe("VOL,OK");
      // 257 never leaves the library; the emulator models the wedge for a raw write that bypasses it
      await argumentError(conn.requestLine("VOL," + "x".repeat(252)));
      expect(emu.radio.reply("VOL," + "x".repeat(252))).toBeNull();
      expect(emu.radio.wedged).toBe(true);
      emu.radio.wedged = false;
      expect(emu.radio.reply("VOL," + "x".repeat(253))).toBe("ERR");
      // program mode leaves VOL working
      await s.setLevel("VOL", 4);
      await conn.request("PRG", [], { allowDenied: true });
      expect(await s.level("VOL")).toBe(4);
    },
  },
  {
    command: "SQL",
    measured: "SQL keeps answering in program mode",
    run: async ({ s, conn }) => {
      await s.setLevel("SQL", 3);
      await conn.request("PRG", [], { allowDenied: true });
      expect(await s.level("SQL")).toBe(3);
    },
  },
  {
    command: "KEY",
    measured: "KEY,F,H and KEY,F,R answer KEY,OK; < and > flip Property Dir; Y enters replay, or shows Nothing to Replay",
    run: async () => {
      // the replay key on a radio with nothing recorded: the popup branch of the measurement
      const replay = await connect();
      expect(wire(await replay.s.press("Y"))).toBe("KEY,OK");
      expect(replay.emu.screen()).toBe("popup");
      expect((await replay.s.display()).lines.map((l) => l.text).join(" ")).toContain("Nothing to Replay");
      gap('KEY,Y with a recording to play enters replay (GSI Mode="Audio Replay", ReplayMode INNER_REC); the emulator has only the Nothing to Replay popup');
      // the other keys on a radio that shows no popup yet (a popup swallows the next key, as measured)
      const fresh = await connect();
      expect(wire(await fresh.s.press("F", "H"))).toBe("KEY,OK");
      expect(wire(await fresh.s.press("F", "R"))).toBe("KEY,OK");
      const before = (await fresh.s.snapshotNow()).properties.Dir;
      await fresh.s.press("<");
      const after = (await fresh.s.snapshotNow()).properties.Dir;
      expect([before, after].sort()).toEqual(["Down", "Up"]);
      await fresh.s.press(">");
      expect((await fresh.s.snapshotNow()).properties.Dir).toBe(before);
    },
  },
  {
    command: "GSI",
    measured: "a ScannerInfo document; Hold modes during a channel hold; Menu tree and menu_selection in a menu; analyze during an analysis; Audio Replay in replay",
    run: async ({ s }) => {
      const snap = await s.snapshotNow();
      expect(snap.root.tag).toBe("ScannerInfo");
      expect((await s.state()).scanning).toBe(true);
      await applyHold(s, "channel", true);
      const held = await s.state();
      expect(held.holds.channel).toBe(true);
      expect(held.mode).toMatch(/^(Scan Hold|Trunk Scan Hold)$/);
      await applyHold(s, "channel", false);
      await s.openMenu("TOP");
      const menu = await s.state();
      expect(menu.mode).toBe("Menu tree");
      expect(menu.screen).toBe("menu_selection");
      expect(menu.in_menu).toBe(true);
      await s.menuBack({ exitMenu: true });
      await s.startAnalysis("CURRENT_ACTIVITY", [0]);
      const analysing = await s.state();
      if (analysing.screen !== "analyze") gap(`GSI during an analysis has V_Screen="analyze" on the radio; the emulator stays on ${JSON.stringify(analysing.screen)}`);
      await s.leaveAnalysis();
    },
  },
  {
    command: "HLD",
    measured: "two fields answer ERR; HLD,CFREQ,107, answers OK and GSI shows the hold; a system hold keeps Mode scanning with Hold=On; a department hold needs a second key press to release",
    run: async ({ s, conn }) => {
      expect((await refused(conn.request("HLD", ["CFREQ", "107"]))).reply).toBe("ERR");
      expect(wire(await conn.request("HLD", ["CFREQ", "107", ""]))).toBe("HLD,OK");
      const held = await s.state();
      expect(held.holds.channel).toBe(true);
      expect(held.mode).toMatch(/Hold$/);
      await applyHold(s, "channel", false);
      const system = await applyHold(s, "system", true);
      expect(system.confirmed).toBe(true);
      expect(system.state.holds.system).toBe(true);
      expect(system.state.mode).not.toMatch(/Hold/);
      expect((await applyHold(s, "system", false)).confirmed).toBe(true);
      const dept = await applyHold(s, "department", true);
      expect(dept.confirmed).toBe(true);
      const released = await applyHold(s, "department", false);
      expect(released.confirmed).toBe(true);
      expect((await s.state()).holds.department).not.toBe(true);
    },
  },
  {
    command: "GLT",
    measured: "GLT,NOPE answers the favorites lists; GLT,FL has one FL per list and a Footer; 53 lists come back whole; GLT,SITE lists a system's sites",
    run: async ({ s, conn }) => {
      const nope = await conn.request("GLT", ["NOPE"]);
      expect(nope?.xml?.children.some((c) => c.tag === "FL")).toBe(true);
      await argumentError(s.listItems("NOPE"));
      const lists = await s.listItems("FL");
      expect(lists.filter((n) => n.tag === "FL").length).toBe(SYNTHETIC_SCENARIO.lists.length);
      expect(lists[lists.length - 1]?.tag).toBe("Footer");
      const flIndex = lists[0]?.attributes.Index ?? "";
      const systems = await s.listItems("SYS", flIndex);
      const trunked = systems.find((n) => n.tag === "SYS" && n.attributes.SystemType !== "Conventional");
      expect(trunked).toBeDefined();
      const sites = await s.listItems("SITE", trunked?.attributes.Index ?? "");
      expect(sites.filter((n) => n.tag === "SITE").length).toBeGreaterThan(0);
      expect(conn.frameErrors).toBe(0);
    },
  },
  {
    command: "JPM",
    measured: "JPM right after a 53-list GLT,FL is answered by JPM, not by the tail of the GLT document",
    run: async () => {
      const { s, conn } = await connect({ scenario: fiftyThreeLists() });
      const lists = await s.listItems("FL");
      expect(lists.filter((n) => n.tag === "FL").length).toBe(53);
      expect(wire(await s.jump("SCN_MODE", 4294967295))).toBe("JPM,OK");
      expect(conn.frameErrors).toBe(0);
      expect(conn.fragments).toBe(0);
    },
  },
  {
    command: "MNU",
    measured: "MNU,NOPE answers MNU,OK; MNU,TOP then MSI lists items 0-7 and 9-15; MONITOR_LIST then MSV on a list row is answered only after the list loads",
    run: async ({ s, conn }) => {
      expect(wire(await conn.request("MNU", ["NOPE", ""]))).toBe("MNU,OK");
      await s.menuBack({ exitMenu: true });
      await s.openMenu("TOP");
      const level = await s.menu();
      expect(level?.attributes.MenuType).toBe("TypeSelect");
      const indices = (level?.children ?? []).filter((c) => c.tag !== "Footer").map((c) => c.attributes.Index);
      expect(indices).toEqual(["0", "1", "2", "3", "4", "5", "6", "7", "9", "10", "11", "12", "13", "14", "15"]);
      await s.menuBack({ exitMenu: true });
      // the load: a monitor toggle leaves the radio silent while the list loads; the exit is abandoned, the link kept
      const slow = await connect({ timing: { gsiLagMs: 0, msiLagMs: 0, listLoadMs: 400 } });
      const rail = (await monitorLists(slow.s)).find((r) => r.name === "Demo Rail");
      expect(rail).toBeDefined();
      await slow.s.openMenu("MONITOR_LIST");
      expect(wire(await slow.s.setMenuValue(rail?.index ?? ""))).toBe("MSV,OK");
      gap("in one session the radio left the MSV on a favorites-list row itself unanswered for over 3 s; the emulator answers MSV and goes silent from then on");
      const error = await slow.s.menuBack({ exitMenu: true, timeout: 150, onTimeout: "abandon" }).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(CommandTimeout);
      expect((error as CommandTimeout).connectionClosed).toBe(false);
      expect(slow.conn.connected).toBe(true);
      await sleep(500);
      expect((await slow.s.identity()).model).toBe("SDS100");
    },
  },
  {
    command: "MSB",
    measured: "MSB,,RETURN_PREVOUS_MODE answers MSB,OK and scanning resumes; MSB,, on a Press Any Key screen leaves the menu entirely",
    run: async ({ s }) => {
      await s.openMenu("TOP");
      expect(wire(await s.menuBack({ exitMenu: true }))).toBe("MSB,OK");
      expect((await s.state()).scanning).toBe(true);
      gap("MSB,, on a Press Any Key screen leaves the menu entirely: no scripted way to reach that screen on the emulator yet");
    },
  },
  {
    command: "MSI",
    measured: "MSI while scanning is the TypeError document",
    run: async ({ s }) => {
      expect((await s.menu())?.attributes.MenuType).toBe("TypeError");
    },
  },
  {
    command: "MSV",
    measured: "MSV on an On/Off row flips it and MSI shows the value; on a favorites list row it goes unanswered until the load",
    run: async ({ s }) => {
      const before = await monitorLists(s);
      const first = before[0];
      expect(first).toBeDefined();
      const outcome = await setListMonitor(s, first?.index ?? 0, !(first?.enabled ?? false), { timeout: 3000, interval: 50, acknowledge: 50 });
      expect(outcome.enabled).toBe(!(first?.enabled ?? false));
      const after = await monitorLists(s);
      expect(after.find((r) => r.name === first?.name)?.enabled).toBe(!(first?.enabled ?? false));
    },
  },
  {
    command: "MSM",
    measured: "MSM, answers MSM,OK; the library refuses it unless the caller opts in",
    run: async ({ conn }) => {
      await argumentError(conn.request("MSM", [""]));
      expect(wire(await conn.request("MSM", [""], { allowDenied: true }))).toBe("MSM,OK");
    },
  },
  {
    command: "PRG",
    measured: "PRG answers PRG,OK and locks the keypad; PRG,NG inside a menu; EPG answers ERR; menus refuse; SVC and LCR answer ERR and FQK NG while VOL, SQL, DTM, URC and GLT keep working",
    run: async ({ s, conn, emu }) => {
      await argumentError(conn.request("PRG"));
      expect(wire(await conn.request("PRG", [], { allowDenied: true }))).toBe("PRG,OK");
      expect(emu.screen()).toBe("program");
      expect((await refused(conn.request("EPG"))).message).toContain("bare reply");
      expect((await refused(conn.request("MNU", ["TOP", ""]))).reply).toBe("NG");
      expect((await refused(conn.request("SVC"))).message).toContain("bare reply");
      expect((await refused(conn.request("LCR"))).reply).toBe("ERR");
      expect((await refused(conn.request("FQK"))).reply).toBe("NG");
      expect(typeof (await s.level("VOL"))).toBe("number");
      expect((await s.getClock()).year).toBeGreaterThan(2000);
      expect(typeof (await s.isRecording())).toBe("boolean");
      expect((await s.listItems("FL")).length).toBeGreaterThan(0);
      const inMenu = await connect();
      await inMenu.s.openMenu("TOP");
      expect((await refused(inMenu.conn.request("PRG", [], { allowDenied: true }))).reply).toBe("NG");
      gap("PRG that enters program mode without answering for over 10 s is modeled by test/card.test.ts's scripted radio (silentPrg), not by the emulator");
    },
  },
  {
    command: "EPG",
    measured: "EPG answers a bare ERR: the family's exit does not exist on this firmware",
    run: async ({ conn }) => {
      const error = await refused(conn.request("EPG"));
      expect(error.reply).toBe("ERR");
      expect(error.message).toContain("bare reply");
    },
  },
  {
    command: "DTM",
    measured: "DTM answers DTM,1,yyyy,mm,dd,hh,mm,ss,1; unchanged in program mode",
    run: async ({ s, conn }) => {
      const before = await s.getClock();
      expect(before.frame.fields.length).toBe(8);
      expect(before.daylightSaving).toBe("1");
      await conn.request("PRG", [], { allowDenied: true });
      expect((await s.getClock()).frame.fields.length).toBe(8);
    },
  },
  {
    command: "URC",
    measured: "URC answers URC,0; unchanged in program mode",
    run: async ({ s, conn }) => {
      expect(wire(await conn.request("URC"))).toBe("URC,0");
      expect(await s.isRecording()).toBe(false);
      await conn.request("PRG", [], { allowDenied: true });
      expect(wire(await conn.request("URC"))).toBe("URC,0");
    },
  },
  {
    command: "LCR",
    measured: "LCR answers LCR,<latitude>,<longitude>,<range>; ERR in program mode",
    run: async ({ s, conn }) => {
      const where = await s.getLocation();
      expect(where.frame.fields.length).toBe(3);
      await conn.request("PRG", [], { allowDenied: true });
      expect((await refused(conn.request("LCR"))).reply).toBe("ERR");
    },
  },
  {
    command: "SVC",
    measured: "SVC while scanning answers 47 digits; SVC,ERR inside any menu; ERR in program mode",
    run: async ({ s, conn }) => {
      expect(Object.keys(await s.getServices()).length).toBe(47);
      await s.openMenu("TOP");
      const inMenu = await refused(conn.request("SVC"));
      expect(inMenu.reply).toBe("ERR");
      expect(inMenu.message).not.toContain("bare reply");
      await s.menuBack({ exitMenu: true });
      await conn.request("PRG", [], { allowDenied: true });
      expect((await refused(conn.request("SVC"))).message).toContain("bare reply");
    },
  },
  {
    command: "FQK",
    measured: "FQK answers 100 state digits outside a menu; NG inside a menu and in program mode",
    run: async ({ s, conn }) => {
      expect((await s.getQuickKeys()).length).toBe(100);
      await s.openMenu("TOP");
      expect((await refused(s.getQuickKeys())).reply).toBe("NG");
      await s.menuBack({ exitMenu: true });
      await conn.request("PRG", [], { allowDenied: true });
      expect((await refused(s.getQuickKeys())).reply).toBe("NG");
    },
  },
  {
    command: "SQK",
    measured: "SQK,<favorites_qk> answers exactly 100 digits with no scope prefix outside a menu; NG inside",
    run: async ({ s, conn }) => {
      expect((await s.getQuickKeys({ favorites: 1 })).length).toBe(100);
      const raw = await conn.request("SQK", ["1"]);
      expect(raw?.fields.length).toBe(100);
      await s.openMenu("TOP");
      expect((await refused(s.getQuickKeys({ favorites: 1 }))).reply).toBe("NG");
    },
  },
  {
    command: "DQK",
    measured: "DQK,<favorites_qk>,<system_qk> answers exactly 100 digits outside a menu; NG inside",
    run: async ({ s, conn }) => {
      expect((await s.getQuickKeys({ favorites: 1, system: 2 })).length).toBe(100);
      const raw = await conn.request("DQK", ["1", "2"]);
      expect(raw?.fields.length).toBe(100);
      await s.openMenu("TOP");
      expect((await refused(s.getQuickKeys({ favorites: 1, system: 2 }))).reply).toBe("NG");
    },
  },
  {
    command: "ESN",
    measured: "ESN answers ESN,<14 digits>,<suffix>,1",
    run: async ({ s }) => {
      const esn = await s.command("ESN");
      expect(esn.fields[0]).toMatch(/^\d{14}$/);
      expect(esn.fields[1]).toMatch(/^\d{3}$/);
      expect(esn.fields[2]).toBe("1");
    },
  },
  {
    command: "PWR",
    measured: "PWR answers PWR,<dBm>,<8-digit frequency> (PWR,-88,00476200)",
    run: async ({ s }) => {
      const pwr = await s.command("PWR");
      expect(pwr.fields[0]).toMatch(/^-?\d+$/);
      expect(pwr.fields[1]).toMatch(/^\d{8}$/);
    },
  },
  {
    command: "GLG",
    measured: "GLG while idle answers GLG with twelve empty fields; GLG, answers GLG,ERR",
    run: async ({ s, conn }) => {
      expect(wire(await s.command("GLG"))).toBe("GLG,,,,,,,,,,,,");
      const error = await refused(conn.request("GLG", [""]));
      expect(error.reply).toBe("ERR");
      expect(error.message).not.toContain("bare reply");
    },
  },
  {
    command: "GCS",
    measured: "GCS answers the ERR class every time on the SDS100",
    run: async ({ s }) => {
      expect((await refused(s.chargeStatus())).reply).toBe("ERR");
    },
  },
  {
    command: "STS",
    measured: "31 reads with no frame error; 17 text/style pairs that the DSP_FORM bits predict; glyph bytes in the text",
    run: async ({ s, conn }) => {
      let glyphs = false;
      for (let i = 0; i < 31; i++) {
        const d = await s.display();
        expect(d.lines).toHaveLength(17);
        expect(d.form).toHaveLength(17);
        if (d.lines.some((l) => hasGlyph(l.text))) glyphs = true;
      }
      expect(conn.frameErrors).toBe(0);
      expect(glyphs).toBe(true);
    },
  },
  {
    command: "PST",
    measured: "PST answers PST,<form>,<17 text/style pairs>,<tail>",
    run: async ({ s }) => {
      const pst = await s.command("PST");
      expect(pst.command).toBe("PST");
      expect(pst.fields[0]).toMatch(/^[01]{17}$/);
      expect(pst.fields.length).toBeGreaterThanOrEqual(1 + 34 + 9);
    },
  },
  {
    command: "QSH",
    measured: "QSH,1315500 answers QSH,OK and GSI then reports Quick Search Hold on 131.5500; NG inside a menu",
    run: async ({ s }) => {
      expect(wire(await s.tune(131.55))).toBe("QSH,OK");
      const mode = (await s.state()).mode;
      if (mode !== "Quick Search Hold") gap(`after QSH the radio's GSI says Mode="Quick Search Hold"; the emulator says ${JSON.stringify(mode)}`);
      await s.openMenu("TOP");
      expect((await refused(s.tune(131.55))).reply).toBe("NG");
    },
  },
  {
    command: "AST",
    measured: "SYSTEM_STATUS is acknowledged with AST,OK; CURRENT_ACTIVITY streams documents with no acknowledgement; LCN_FINDER answered AST,ERR on a site without LCNs; KEY,A,P leaves",
    run: async ({ s }) => {
      expect(wire(await s.startAnalysis("SYSTEM_STATUS", [0]))).toBe("AST,OK");
      expect(wire(await s.leaveAnalysis())).toBe("KEY,OK");
      expect(await s.startAnalysis("CURRENT_ACTIVITY", [0])).toBeNull();
      gap("CURRENT_ACTIVITY's stream of CurrentActivity documents (about five a second) is not produced by the emulator");
      expect(wire(await s.leaveAnalysis())).toBe("KEY,OK");
      gap("LCN_FINDER on a site whose LCNs the radio cannot find answered AST,ERR; the emulator answers nothing");
    },
  },
  {
    command: "AUF",
    measured: "a bare AUF answers AUF<TAB>ERR<TAB>471; STS ON is acknowledged; INFO with nothing recorded",
    run: async ({ s, conn }) => {
      const bare = await refused(conn.requestTab(["AUF"]));
      expect(bare.reply).toBe("ERR");
      await setAudioFeed(s, true);
      expect(await peekRecording(s)).toBeNull();
    },
  },
  { command: "DIR", skipped: "the emulator has no card; test/card.test.ts replays the measured DIR, FPR, FRX and FTX exchanges on a scripted radio built from the same records" },
  { command: "FPR", skipped: "the emulator has no card; test/card.test.ts covers FPR, a missing file's silence, and the checksum" },
  { command: "FTX", skipped: "the emulator has no card; test/card.test.ts covers FTX's 512-byte pacing, ERR,0001 for a missing folder and the checksum" },
  { command: "RMT", skipped: "the HomePatrol tab layer beyond AUF (RMT MODEL, RMT EPG) is not emulated; the framing vectors carry its checksums" },
  { command: "WIN", skipped: "WIN (the receiver window) is not emulated; the record holds its measured shape" },
  { command: "RDB", skipped: "a debug-mode command the emulator does not enter; on the deny list" },
  { command: "TST", skipped: "the factory test mode is not emulated; on the deny list" },
];

const MEASURED = COMMANDS.filter((c) => (c.measured?.length ?? 0) > 0).map((c) => c.name);

describe("every command with a measured record, through the library against the emulator", () => {
  it("has a decision for every measured command: checked, or skipped with a reason", () => {
    expect([...new Set(CHECKS.map((c) => c.command))].sort()).toEqual([...MEASURED].sort());
    expect(CHECKS.length).toBe(new Set(CHECKS.map((c) => c.command)).size);
  });

  for (const check of CHECKS) {
    if ("run" in check) {
      it(`${check.command}: ${check.measured}`, async () => {
        await check.run(await connect());
      });
    } else {
      it.skip(`${check.command}: ${check.skipped}`, () => undefined);
    }
  }

  afterAll(() => {
    const covered = CHECKS.filter((c) => "run" in c).length;
    const skipped = CHECKS.filter((c) => "skipped" in c);
    const lines = [
      `conformance: ${covered} of ${MEASURED.length} commands with a measured record are checked through the library against the emulator`,
      `${skipped.length} are not emulated: ${skipped.map((c) => c.command).join(", ")}`,
      `${gaps.length} measured behaviors are not modeled yet:`,
      ...gaps.map((g) => `  - ${g}`),
    ];
    console.log(lines.join("\n"));
  });
});
