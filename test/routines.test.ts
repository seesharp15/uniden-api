import { afterEach, describe, expect, it } from "vitest";
import { Connection, Scanner, ScriptedPort, applyHold, classifierFrom, monitorLists, resumeScan, setListMonitor, switchOnOffRow, type ScannerData } from "../src/core/index.js";
import { COMMANDS, ENUMS, MODEL_RECORDS, SCAN_RULES, SENTINELS } from "../src/data/index.js";

const data: ScannerData = { commands: COMMANDS, enums: ENUMS, scanRules: SCAN_RULES, sentinels: SENTINELS, models: MODEL_RECORDS };
const open: Connection[] = [];
afterEach(async () => {
  for (const c of open.splice(0)) await c.close();
});

/** A tiny radio model: a system that can be held, a menu, and a monitor list that loads slowly. */
class Radio {
  systemHold = "Off";
  fn = "Off";
  menuOpen = false;
  lists: { index: string; name: string; value: string }[] = [
    { index: "0", name: "Alpha", value: "On" },
    { index: "1", name: "Beta", value: "Off" },
  ];
  loading: { index: string; until: number } | null = null;
  readonly written: string[] = [];
  lastA = -Infinity;

  gsi(): string {
    const mode = this.menuOpen ? "Menu tree" : "Scan Mode";
    const screen = this.menuOpen ? "menu_selection" : "conventional_scan";
    const body = this.menuOpen
      ? `<Property F="${this.fn}"/>`
      : `<MonitorList Name="Alpha" Index="0" DB_Counter="1"/><System Name="Sys" Index="10" Hold="${this.systemHold}"/><ConvFrequency Name="Ch" Index="30" Freq="154.4150MHz" Hold="Off"/><Property F="${this.fn}"/>`;
    return `GSI,<XML>,\r<ScannerInfo Mode="${mode}" V_Screen="${screen}">${body}</ScannerInfo>\r`;
  }

  msi(): string {
    if (!this.menuOpen) return 'MSI,<XML>,\r<MSI MenuType="TypeError"><MenuErrorMsg Text="not in a menu"/><Footer No="1" EOT="1"/></MSI>\r';
    const items = this.lists.map((l) => `<MenuItem Name="${l.name}" Index="${l.index}" Value="${l.value}"/>`).join("");
    return `MSI,<XML>,\r<MSI MenuType="TypeSelect" Name="Select Lists to Monitor">${items}<Footer No="1" EOT="1"/></MSI>\r`;
  }

  handle = (line: string): string | undefined => {
    this.written.push(line);
    const [name = "", ...f] = line.split(",");
    if (this.loading && Date.now() >= this.loading.until) {
      const l = this.lists.find((x) => x.index === this.loading?.index);
      if (l) l.value = l.value === "On" ? "Off" : "On";
      this.loading = null;
    }
    switch (name) {
      case "GSI":
        return this.gsi();
      case "MSI":
        return this.loading ? undefined : this.msi();
      case "MNU":
        this.menuOpen = true;
        return "MNU,OK\r";
      case "MSB":
        if (this.loading) return undefined;
        this.menuOpen = false;
        return "MSB,OK\r";
      case "MSV": {
        const l = this.lists.find((x) => x.index === f[1]);
        if (!l) return "MSV,ERR\r";
        if (l.name === "Beta") {
          this.loading = { index: l.index, until: Date.now() + 120 };
          return undefined; // answered only when the load finishes
        }
        l.value = l.value === "On" ? "Off" : "On";
        return "MSV,OK\r";
      }
      case "HLD":
        if (f[0] === "SYS") this.systemHold = "On";
        return "HLD,OK\r";
      case "KEY":
        if (f[0] === "F") this.fn = this.fn === "On" ? "Off" : "On";
        // System: a press holds; on a held system, a second press within 2 s releases it (the owner, 2026-10-03)
        if (f[0] === "A" && this.fn === "Off") {
          const now = Date.now();
          if (this.systemHold === "Off") this.systemHold = "On";
          else if (now - this.lastA < 2000) this.systemHold = "Off";
          this.lastA = now;
        }
        return "KEY,OK\r";
      case "JPM":
        this.menuOpen = false;
        return "JPM,OK\r";
      default:
        return `${name},OK\r`;
    }
  };
}

async function setup() {
  const radio = new Radio();
  const port = new ScriptedPort({ handler: radio.handle });
  const conn = new Connection(port, { timeout: 300, classifier: classifierFrom(COMMANDS) });
  await conn.open();
  open.push(conn);
  return { radio, s: new Scanner(conn, data, { model: "SDS100" }) };
}

describe("routines", () => {
  it("engages a system hold with HLD and releases it with the soft key, confirming each", async () => {
    const { radio, s } = await setup();
    const on = await applyHold(s, "system", true, { timeout: 1000 });
    expect(on).toMatchObject({ confirmed: true, observed: true, changed: true });
    expect(radio.written).toContain("HLD,SYS,10,");
    const again = await applyHold(s, "system", true);
    expect(again.changed).toBe(false);
    const off = await applyHold(s, "system", false, { timeout: 1000 });
    expect(off).toMatchObject({ confirmed: true, observed: false, changed: true });
    expect(radio.written).toContain("KEY,A,P");
    expect(radio.systemHold).toBe("Off");
  });

  it("a site hold goes through the Function layer", async () => {
    const { radio, s } = await setup();
    await expect(applyHold(s, "site", true)).rejects.toThrow(/not reported/);
    expect(radio.written.filter((w) => w.startsWith("KEY"))).toEqual([]);
  });

  it("resumeScan sends nothing when already scanning, and exits a menu when it is not", async () => {
    const { radio, s } = await setup();
    const idle = await resumeScan(s, { timeout: 2000 });
    expect(idle).toMatchObject({ changed: false, confirmed: true, steps: [] });
    radio.menuOpen = true;
    const resumed = await resumeScan(s, { timeout: 2000 });
    expect(resumed.steps).toEqual(["exit the menu"]);
    expect(resumed.confirmed).toBe(true);
    expect(radio.written).toContain("MSB,,RETURN_PREVOUS_MODE");
  });

  it("resumeScan releases a hold before falling back to a mode jump", async () => {
    const { radio, s } = await setup();
    radio.systemHold = "On";
    const r = await resumeScan(s, { timeout: 2000 });
    expect(r.steps).toEqual(["release the system hold"]);
    expect(r.confirmed).toBe(true);
    expect(radio.written).not.toContain("JPM,SCN_MODE,4294967295");
  });

  it("reads the monitor lists and backs out of the menu", async () => {
    const { radio, s } = await setup();
    const lists = await monitorLists(s);
    expect(lists.map((l) => [l.name, l.enabled])).toEqual([
      ["Alpha", true],
      ["Beta", false],
    ]);
    expect(radio.menuOpen).toBe(false);
    expect(radio.written).toEqual(["MNU,MONITOR_LIST,", "MSI", "MSB,,RETURN_PREVOUS_MODE"]);
  });

  it("switching a list survives the radio's silence while it loads", async () => {
    const { radio, s } = await setup();
    const messages: string[] = [];
    const outcome = await setListMonitor(s, "1", true, { timeout: 3000, interval: 50, acknowledge: 40, observe: (p) => p.message && messages.push(p.message) });
    expect(outcome).toMatchObject({ name: "Beta", enabled: true, changed: true, confirmed: true, reconciled: false });
    expect(messages.some((m) => /no reply|late reply|discarded/.test(m))).toBe(true);
    expect(radio.menuOpen).toBe(false);
    expect(s.connection.connected).toBe(true);
  });

  it("a list already in the wanted state is left alone", async () => {
    const { radio, s } = await setup();
    const outcome = await setListMonitor(s, "0", true, { timeout: 1000, interval: 50 });
    expect(outcome.changed).toBe(false);
    expect(radio.written.filter((w) => w.startsWith("MSV"))).toEqual([]);
  });

  it("switchOnOffRow flips a row in place and leaves --- rows alone", async () => {
    const { radio, s } = await setup();
    radio.menuOpen = true;
    radio.lists.push({ index: "2", name: "Gamma", value: "---" });
    const flipped = await switchOnOffRow(s, "Alpha");
    expect(flipped).toEqual({ before: "On", after: "Off", switched: true });
    const dashes = await switchOnOffRow(s, "Gamma");
    expect(dashes.switched).toBe(false);
    await expect(switchOnOffRow(s, "Nope")).rejects.toThrow(/no row/);
  });
});
