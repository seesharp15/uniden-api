import { afterEach, describe, expect, it } from "vitest";
import { ArgumentError, CommandRefused, Connection, ProtocolError, Scanner, ScriptedPort, classifierFrom, type ScannerData, type ScriptedPortOptions } from "../src/core/index.js";
import { COMMANDS, ENUMS, MODEL_RECORDS, SCAN_RULES, SENTINELS } from "../src/data/index.js";

const data: ScannerData = { commands: COMMANDS, enums: ENUMS, scanRules: SCAN_RULES, sentinels: SENTINELS, models: MODEL_RECORDS };
const open: Connection[] = [];
afterEach(async () => {
  for (const c of open.splice(0)) await c.close();
});

const GSI = (body: string, mode = "Scan Mode", screen = "conventional_scan") => `GSI,<XML>,\r<ScannerInfo Mode="${mode}" V_Screen="${screen}">${body}</ScannerInfo>\r`;

async function scanner(handler: ScriptedPortOptions["handler"], model = "SDS100") {
  const port = new ScriptedPort({ handler });
  const conn = new Connection(port, { timeout: 300, classifier: classifierFrom(COMMANDS) });
  await conn.open();
  open.push(conn);
  return { port, s: new Scanner(conn, data, { model }) };
}

/** A small radio: answers the commands these tests use, by name. */
function radio(overrides: Record<string, (fields: string[]) => string | undefined> = {}) {
  return (line: string) => {
    const [name = "", ...fields] = line.split(",");
    const custom = overrides[name];
    if (custom) return custom(fields);
    switch (name) {
      case "MDL":
        return "MDL,SDS100\r";
      case "VER":
        return "VER,Version 1.23.15\r";
      case "VOL":
        return fields.length ? "VOL,OK\r" : "VOL,5\r";
      case "SQL":
        return fields.length ? "SQL,OK\r" : "SQL,3\r";
      case "GSI":
        return GSI('<MonitorList Name="Demo" Index="1" DB_Counter="7"/><System Name="Sys" Index="10" Hold="Off"/><Property F="Off" VOL="5" SQL="3" Rssi="-999" Sig="2"/>');
      case "STS":
        return "STS,01100,a,,b,,c,,d,,e,,0,1,0,0,,,0,OFF,3\r";
      case "SVC":
        return fields.length ? "SVC,OK\r" : "SVC," + Array(47).fill("1").join(",") + "\r";
      case "FQK":
        return fields.length ? "FQK,OK\r" : "FQK," + Array(100).fill("0").join(",") + "\r";
      case "SQK":
        return fields.length > 1 ? "SQK,OK\r" : "SQK," + Array(100).fill("1").join(",") + "\r";
      case "DTM":
        return fields.length ? "DTM,OK\r" : "DTM,1,2026,10,03,14,05,09,1\r";
      case "LCR":
        return fields.length ? "LCR,OK\r" : "LCR,41.1,-73.5,10.0\r";
      case "URC":
        return fields.length ? "URC,OK\r" : "URC,0\r";
      case "GCS":
        return "GCS,CST=2,VOLT=4120mV:85%,CURR= -210mA,TEMP= 31.5C\n";
      case "GLT":
        return 'GLT,<XML>,\r<GLT><FL Name="A" Index="1"/><Footer No="1" EOT="1"/></GLT>\r';
      case "MSI":
        return 'MSI,<XML>,\r<MSI MenuType="TypeSelect" Name="Settings"><MenuItem Name="Adjust Key Beep" Index="1"/><Footer No="1" EOT="1"/></MSI>\r';
      default:
        return `${name},OK\r`;
    }
  };
}

describe("Scanner", () => {
  it("reads identity in one transaction", async () => {
    const { port, s } = await scanner(radio());
    expect(await s.identity()).toEqual({ model: "SDS100", firmware: "Version 1.23.15" });
    expect(port.written).toEqual(["MDL", "VER"]);
  });

  it("validates levels against the model's range before sending", async () => {
    const { port, s } = await scanner(radio());
    expect(await s.level("VOL")).toBe(5);
    await s.setLevel("VOL", 7);
    await expect(s.setLevel("VOL", 16)).rejects.toBeInstanceOf(ArgumentError);
    await expect(s.setLevel("SQL", -1)).rejects.toBeInstanceOf(ArgumentError);
    expect(port.written).toEqual(["VOL", "VOL,7"]);
    const sds200 = await scanner(radio(), "SDS200");
    await sds200.s.setLevel("VOL", 29);
    await expect(sds200.s.setLevel("SQL", 20)).rejects.toBeInstanceOf(ArgumentError);
  });

  it("knows the levels of a model's variants and of the BCDx36HP, 0-15 as the SDS100's", async () => {
    for (const model of ["BCD436HP", "BCD536HP", "SDS100E", "USDS100"]) {
      const { port, s } = await scanner(radio(), model);
      await s.setLevel("VOL", 15);
      await s.setLevel("SQL", 15);
      await expect(s.setLevel("VOL", 16)).rejects.toBeInstanceOf(ArgumentError);
      expect(port.written).toEqual(["VOL,15", "SQL,15"]);
    }
    const { s } = await scanner(radio(), "SDS200E");
    await s.setLevel("VOL", 29);
  });

  it("folds a snapshot into scan state with the sentinel applied", async () => {
    const { s } = await scanner(radio());
    const state = await s.state();
    expect(state.scanning).toBe(true);
    expect(state.favorites_list).toBe("Demo");
    expect(state.rssi).toEqual({ dbm: null, text: "--" });
    expect(state.database_counter).toBe(7);
  });

  it("parses the display with the STS tail names from the data", async () => {
    const { s } = await scanner(radio());
    const d = await s.display();
    expect(d.lines).toHaveLength(5);
    expect(d.extra.backlight_color).toBe("OFF");
  });

  it("refuses unknown keys, modes and bad frequencies", async () => {
    const { port, s } = await scanner(radio());
    await s.press("M");
    await s.press("F", "H");
    await expect(s.press("MM")).rejects.toBeInstanceOf(ArgumentError);
    await expect(s.press("#")).rejects.toBeInstanceOf(ArgumentError);
    await expect(s.press("M", "X")).rejects.toBeInstanceOf(ArgumentError);
    await s.tune("154.4150");
    await expect(s.tune("154.41501")).rejects.toBeInstanceOf(ArgumentError);
    await s.scan();
    await expect(s.jump("WX_MODE", "")).rejects.toBeInstanceOf(ArgumentError);
    await expect(s.jump("UREC_MODE")).rejects.toBeInstanceOf(ArgumentError);
    expect(port.written).toEqual(["KEY,M,P", "KEY,F,H", "QSH,1544150", "JPM,SCN_MODE,4294967295"]);
  });

  it("builds target fields from the matrix and checks the database generation", async () => {
    const { port, s } = await scanner(radio());
    await s.hold({ kind: "SYS", index: 10 });
    await s.move({ kind: "DEPT", index: 20, parent: 10 }, "previous", 2);
    await s.avoid({ kind: "DEPT", index: 20, parent: 10 }, 1);
    expect(port.written).toEqual(["HLD,SYS,10,", "PRV,DEPT,20,10,2", "AVD,DEPT,20,,1"]);
    expect(() => s.targetFields({ kind: "AFREQ", index: 1 }, "HLD")).toThrow(ArgumentError);
    expect(() => s.targetFields({ kind: "STGID", index: 1 }, "NXT")).toThrow(ArgumentError);
    await expect(s.avoid({ kind: "SYS", index: 10 }, 9)).rejects.toBeInstanceOf(ArgumentError);
    await expect(s.hold({ kind: "SYS", index: 10, databaseCounter: 6 })).rejects.toThrow(/DB_Counter/);
    await s.hold({ kind: "SYS", index: 10, databaseCounter: 7 });
  });

  it("lists with the right parent rule", async () => {
    const { port, s } = await scanner(radio());
    expect((await s.listItems("FL")).map((n) => n.tag)).toEqual(["FL", "Footer"]);
    await s.listItems("SYS", 1);
    await expect(s.listItems("SYS")).rejects.toBeInstanceOf(ArgumentError);
    await expect(s.listItems("FL", 1)).rejects.toBeInstanceOf(ArgumentError);
    await expect(s.listItems("NOPE")).rejects.toBeInstanceOf(ArgumentError);
    expect(port.written).toEqual(["GLT,FL", "GLT,SYS,1"]);
  });

  it("quick keys and services round-trip with their slot rules", async () => {
    const { port, s } = await scanner(radio());
    expect((await s.getQuickKeys()).length).toBe(100);
    await s.setQuickKey(3, true);
    await s.setQuickKey(4, false, { favorites: 1 });
    expect(port.written[1]?.startsWith("FQK,0,0,0,2,0")).toBe(true);
    expect(port.written[2]?.startsWith("SQK,1,0,0,0,0,1,0")).toBe(true);
    await expect(s.setQuickKey(100, true)).rejects.toBeInstanceOf(ArgumentError);
    await expect(s.getQuickKeys({ system: 1 })).rejects.toBeInstanceOf(ArgumentError);
    const flags = await s.getServices();
    expect(Object.keys(flags)).toHaveLength(47);
    expect(flags.PST1).toBe(true);
    await s.setService("Fire Dispatch", false);
    const last = port.written[port.written.length - 1] ?? "";
    expect(last.split(",")).toHaveLength(48);
    expect(last.split(",")[3]).toBe("0");
    await expect(s.setService("Nope", true)).rejects.toBeInstanceOf(ArgumentError);
  });

  it("reads the clock, location, recording and charge state", async () => {
    const { port, s } = await scanner(radio());
    const clock = await s.getClock();
    expect(clock).toMatchObject({ year: 2026, month: 10, day: 3, hour: 14, minute: 5, second: 9, daylightSaving: "1", rtcOk: true });
    await s.setClock({ year: 2026, month: 1, day: 2, hour: 3, minute: 4, second: 5 }, 0);
    expect(port.written[1]).toBe("DTM,0,2026,01,02,03,04,05");
    const loc = await s.getLocation();
    expect(loc.range).toBe("10.0");
    await expect(s.setLocation(91, 0, 1)).rejects.toBeInstanceOf(ArgumentError);
    expect(await s.isRecording()).toBe(false);
    await s.record(true);
    const charge = await s.chargeStatus();
    expect(charge).toMatchObject({ status: 2, millivolts: 4120, percent: 85, milliamps: -210, celsius: 31.5 });
  });

  it("joins menu pages, converts commas to tabs in MSV, and spells the exit as Uniden does", async () => {
    let page = 0;
    const { port, s } = await scanner(
      radio({
        MSI: () => {
          page = (page % 2) + 1;
          return page === 1
            ? 'MSI,<XML>,\r<MSI MenuType="TypeSelect" Name="Big"><MenuItem Name="One" Index="1"/><Footer No="1" EOT="0"/></MSI>\r'
            : 'MSI,<XML>,\r<MSI MenuType="TypeSelect" Name="Big"><MenuItem Name="Two" Index="2"/><Footer No="2" EOT="1"/></MSI>\r';
        },
      }),
    );
    await s.openMenu("TOP");
    await expect(s.openMenu("SCAN_SITE")).rejects.toBeInstanceOf(ArgumentError);
    const level = await s.menu();
    expect(level?.children.map((c) => c.attributes.Name ?? c.tag)).toEqual(["One", "Two", "Footer"]);
    await s.setMenuValue("a,b");
    await s.menuBack({ exitMenu: true });
    expect(port.written).toEqual(["MNU,TOP,", "MSI", "MSI", "MSV,,a\tb", "MSB,,RETURN_PREVOUS_MODE"]);
  });

  it("checks analysis parameters and refuses removed modes on the SDS100", async () => {
    const { port, s } = await scanner(radio());
    await s.startAnalysis("CURRENT_ACTIVITY", [12]);
    expect(port.written).toEqual(["AST,CURRENT_ACTIVITY,12"]);
    expect(() => s.checkAnalysis("CURRENT_ACTIVITY", [])).toThrow(ArgumentError);
    expect(() => s.checkAnalysis("RF_POWER_PLOT", [1000000, "NFM", 300])).toThrow(ArgumentError);
    await expect(s.startAnalysis("BAND_SCOPE", [1544150, 200, 500, "NFM"])).rejects.toThrow(/removed/);
    await expect(s.toggleAnalysisPause("BAND_SCOPE")).rejects.toBeInstanceOf(ArgumentError);
  });

  it("refuses a denied command unless opted in, and ERR becomes CommandRefused", async () => {
    const { s } = await scanner(radio({ PRG: () => "PRG,OK\r", XYZ: () => "ERR\r" }));
    await expect(s.command("PRG")).rejects.toThrow(/deny list/);
    expect((await s.command("PRG", [], { allowDenied: true })).fields).toEqual(["OK"]);
    await expect(s.command("XYZ")).rejects.toBeInstanceOf(CommandRefused);
  });

  it("protocol errors name what was expected", async () => {
    const { s } = await scanner(radio({ VOL: () => "VOL,high\r", GCS: () => "GCS,???\r" }));
    await expect(s.level("VOL")).rejects.toBeInstanceOf(ProtocolError);
    await expect(s.chargeStatus()).rejects.toBeInstanceOf(ProtocolError);
  });

  it("answers readings from the radio's push while it is fresh, and arms it again once it goes quiet", async () => {
    const { port, s } = await scanner(radio({ PSI: () => undefined }));
    await s.push(100);
    expect(port.written).toContain("PSI,100");
    await port.emit('PSI,<XML>,\r<ScannerInfo Mode="Trunk Scan" V_Screen="trunk_scan"><Property F="Off" VOL="5" SQL="3"/></ScannerInfo>\r');
    await new Promise((r) => setTimeout(r, 20));
    const pushed = await s.reading();
    expect(pushed.mode).toBe("Trunk Scan");
    expect(port.written.filter((l) => l === "GSI")).toHaveLength(0);
    // stale: a GSI read answers, and PSI is sent again
    (s as unknown as { pushed: { at: number } }).pushed.at -= 5000;
    (s as unknown as { pushArmedAt: number }).pushArmedAt -= 5000;
    expect((await s.reading()).mode).toBe("Scan Mode");
    expect(port.written.filter((l) => l === "PSI,100")).toHaveLength(2);
    // a raw PSI,0 keeps it off
    s.followRawPush("PSI", [0]);
    expect(s.pushing).toBe(0);
    expect(s.pushedSnapshot()).toBeNull();
  });
});
