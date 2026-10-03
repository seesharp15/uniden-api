/**
 * The emulated SDS100: a state machine that answers the remote command protocol as the real
 * radio does, with the real parser's quirks and the measured timing. Nothing persists; nothing
 * destructive happens; every timer is injectable so tests run on fake time.
 */
import type { EnumsFile, MenuTree } from "../data/types.js";
import { MenuEngine } from "./menu.js";
import { MSI_TYPE_ERROR, STS_TAIL, esc, inputLines, menuLines, popupLines, renderGlt, renderGsi, renderMsiInput, renderMsiSelect, renderSts, scanLines, xmlReply, type GsiContext, type Line } from "./render.js";
import type { Scenario, ScenarioChannel, ScenarioList, ScenarioSystem } from "./scenario.js";

export interface Timing {
  /** How long a popup (holds, Close Call, quick key) shows and swallows the next key. */
  popupMs: number;
  /** How long Func stays lit without another key. */
  funcMs: number;
  /** How long the knob stays in volume or squelch mode without a turn. */
  knobIdleMs: number;
  /** How far GSI trails the screen after a change. 0 turns the lag off. */
  gsiLagMs: number;
  /** How long MSI still describes the previous level after a key. */
  msiLagMs: number;
  /** How long switching a favorites list silences the radio. */
  listLoadMs: number;
  /** How long the radio sits on each channel while sweeping. */
  dwellMs: number;
}

export const DEFAULT_TIMING: Timing = { popupMs: 2000, funcMs: 4000, knobIdleMs: 10_000, gsiLagMs: 1500, msiLagMs: 300, listLoadMs: 4000, dwellMs: 1500 };

export interface Timers {
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

export interface RadioOptions {
  scenario: Scenario;
  menuTree: MenuTree;
  enums: EnumsFile;
  timing?: Partial<Timing>;
  clock?: () => number;
  timers?: Timers;
  seed?: number;
}

export type ScreenKind = "scanning" | "func" | "menu" | "popup" | "hold" | "knob" | "program" | "replay" | "quick-key-nav";

interface Position {
  list: number;
  system: number;
  site: number;
  department: number;
  channel: number;
}

const UNNAMED = 4294967295;
const RECEIVE_BUFFER = 256;

/** A deterministic generator for anything random (which channel receives), from a seed. */
function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 10_000) / 10_000;
  };
}

export class EmulatedRadio {
  readonly scenario: Scenario;
  readonly menu: MenuEngine;
  readonly timing: Timing;
  readonly settings = new Map<string, string>();
  readonly log: string[] = [];
  private readonly clock: () => number;
  private readonly timers: Timers;
  private readonly random: () => number;

  // state
  volume: number;
  squelch: number;
  backlight: number;
  func = false;
  knob: "volume" | "squelch" | null = null;
  holds = { system: false, department: false, site: false, channel: false };
  popup: string[] | null = null;
  programMode = false;
  dir: "Up" | "Down" = "Up";
  quickKeys = new Map<string, "on" | "off">();
  services: string[];
  recording = false;
  closeCall: string;
  attenuator = false;
  receiving = false;
  pos: Position = { list: 0, system: 0, site: 0, department: 0, channel: 0 };
  /** Lists loading after a monitor toggle: the radio answers nothing until this clears. */
  loadingUntil = 0;
  /** The screen as it was gsiLagMs ago, for GSI's lag. */
  private screenChangedAt = 0;
  private lastGsiContext: GsiContext | null = null;
  private lastMenuSnapshot: { msi: string; at: number } | null = null;
  private timersHeld: unknown[] = [];
  private popupHandle: unknown = null;
  private funcHandle: unknown = null;
  private knobHandle: unknown = null;
  private sweepHandle: unknown = null;
  readonly listeners = new Set<(kind: ScreenKind) => void>();
  /** Set when a 257-byte line wedged the link: nothing answers until the port reopens. */
  wedged = false;
  /** Set when a quick-key toggle popup overlays the screen. */
  private quickKeyNav: { digits: string } | null = null;

  constructor(options: RadioOptions) {
    this.scenario = options.scenario;
    this.timing = { ...DEFAULT_TIMING, ...(options.timing ?? {}), ...(options.scenario.dwellMs ? { dwellMs: options.scenario.dwellMs } : {}) };
    this.clock = options.clock ?? (() => Date.now());
    this.timers = options.timers ?? { setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: (h) => { clearTimeout(h as ReturnType<typeof setTimeout>); } };
    this.random = rng(options.seed ?? 1);
    this.menu = new MenuEngine({
      tree: options.menuTree,
      scenario: options.scenario,
      settings: this.settings,
      instanceValue: (kind, name) => {
        if (kind !== "favorites-list") return undefined;
        const list = options.scenario.lists.find((l) => l.name === name);
        if (!list) return undefined;
        return (list.quickKey !== undefined ? this.quickKeys.get(list.quickKey) === "on" : list.monitor) ? "On" : "Off";
      },
    });
    this.volume = options.scenario.settings.volume;
    this.squelch = options.scenario.settings.squelch;
    this.backlight = options.scenario.settings.backlight ?? 100;
    this.closeCall = options.scenario.settings.closeCall ?? "Off";
    this.services = options.scenario.settings.services ?? Array.from({ length: 47 }, (_, i) => (i < 25 ? "1" : "0"));
    for (const l of options.scenario.lists) if (l.quickKey !== undefined) this.quickKeys.set(l.quickKey, l.monitor ? "on" : "off");
    this.pos = this.firstPosition();
    this.sweep();
  }

  // Scenario walk ---------------------------------------------------------------------------------

  /** The Index the radio would print for an object: a stable handle, unique across the scenario. */
  private indexOf(kind: "system" | "site" | "department" | "channel", obj: object): number {
    const lists = this.scenario.lists;
    const systems = lists.flatMap((l) => l.systems);
    switch (kind) {
      case "system":
        return 100 + systems.indexOf(obj as ScenarioSystem);
      case "site":
        return 200 + systems.flatMap((x) => x.sites ?? []).indexOf(obj as NonNullable<ScenarioSystem["sites"]>[number]);
      case "department":
        return 300 + systems.flatMap((x) => x.departments).indexOf(obj as ScenarioSystem["departments"][number]);
      case "channel":
        return 500 + systems.flatMap((x) => x.departments.flatMap((d) => d.channels)).indexOf(obj as ScenarioChannel);
    }
  }

  private monitored(): ScenarioList[] {
    return this.scenario.lists.filter((l) => (l.quickKey !== undefined ? this.quickKeys.get(l.quickKey) === "on" : l.monitor));
  }

  private firstPosition(): Position {
    return { list: 0, system: 0, site: 0, department: 0, channel: 0 };
  }

  private at(): { list: ScenarioList; system: ScenarioSystem; department: ScenarioSystem["departments"][number] | undefined; channel: ScenarioChannel | undefined; site: NonNullable<ScenarioSystem["sites"]>[number] | undefined } | null {
    const lists = this.monitored();
    const list = lists[this.pos.list % Math.max(1, lists.length)];
    if (!list) return null;
    const system = list.systems[this.pos.system % Math.max(1, list.systems.length)];
    if (!system) return null;
    const department = system.departments[this.pos.department % Math.max(1, system.departments.length)];
    const channel = department?.channels[this.pos.channel % Math.max(1, department.channels.length)];
    const site = system.sites?.[this.pos.site % Math.max(1, system.sites.length)];
    return { list, system, department, channel, site };
  }

  /** Moves to the next object the sweep would visit, honouring holds and direction. */
  private step(): void {
    const here = this.at();
    if (!here) return;
    const dir = this.dir === "Up" ? 1 : -1;
    if (this.holds.channel) return;
    if (this.holds.department) {
      this.pos.channel = (this.pos.channel + dir + (here.department?.channels.length ?? 1)) % Math.max(1, here.department?.channels.length ?? 1);
      return;
    }
    if (this.holds.system || this.holds.site) {
      this.pos.channel = this.pos.channel + dir;
      if (this.pos.channel >= (here.department?.channels.length ?? 1) || this.pos.channel < 0) {
        this.pos.channel = this.pos.channel < 0 ? 0 : 0;
        this.pos.department = (this.pos.department + dir + here.system.departments.length) % here.system.departments.length;
      }
      return;
    }
    this.pos.channel += dir;
    if (this.pos.channel >= (here.department?.channels.length ?? 1) || this.pos.channel < 0) {
      this.pos.channel = 0;
      this.pos.department += dir;
      if (this.pos.department >= here.system.departments.length || this.pos.department < 0) {
        this.pos.department = 0;
        this.pos.system += dir;
        if (this.pos.system >= here.list.systems.length || this.pos.system < 0) {
          this.pos.system = 0;
          const lists = this.monitored();
          this.pos.list = (this.pos.list + dir + lists.length) % Math.max(1, lists.length);
        }
      }
      if (this.pos.department < 0) this.pos.department = Math.max(0, here.system.departments.length - 1);
      if (this.pos.system < 0) this.pos.system = Math.max(0, here.list.systems.length - 1);
    }
    this.receiving = this.random() < 0.3;
  }

  private sweep(): void {
    if (this.sweepHandle) this.timers.clearTimeout(this.sweepHandle);
    this.sweepHandle = this.timers.setTimeout(() => {
      if (!this.menu.open && !this.programMode) this.step();
      this.sweep();
    }, this.timing.dwellMs);
    this.timersHeld.push(this.sweepHandle);
  }

  // Screens ---------------------------------------------------------------------------------------

  screenKind(): ScreenKind {
    if (this.programMode) return "program";
    if (this.menu.open) return "menu";
    if (this.quickKeyNav) return "quick-key-nav";
    if (this.popup) return "popup";
    if (this.knob) return "knob";
    if (this.func) return "func";
    if (this.holds.channel || this.holds.department || this.holds.site || this.holds.system) return "hold";
    return "scanning";
  }

  private touch(): void {
    this.screenChangedAt = this.clock();
    for (const l of this.listeners) l(this.screenKind());
  }

  /**
   * A quick-key status row as the specification's example reads (`F0:01234-6*789`, RC2 p.18): a
   * digit where that quick key is assigned, `-` where it is not, `*` on the one being scanned now.
   */
  private qkRow(assigned: Set<string>, current: string | undefined): string {
    return Array.from({ length: 10 }, (_, i) => {
      const k = String(i);
      if (k === current) return "*";
      return assigned.has(k) ? k : "-";
    }).join("");
  }

  private fqkRow(): string {
    const here = this.at();
    return this.qkRow(new Set([...this.quickKeys.keys()].map((k) => String(Number(k) % 10))), here?.list.quickKey === undefined ? undefined : String(Number(here.list.quickKey) % 10));
  }

  private sqkRow(): string {
    const here = this.at();
    const assigned = new Set((here?.list.systems ?? []).map((x) => x.quickKey).filter((q): q is string => q !== undefined).map((q) => String(Number(q) % 10)));
    return this.qkRow(assigned, here?.system.quickKey === undefined ? undefined : String(Number(here.system.quickKey) % 10));
  }

  private dqkRow(): string {
    const here = this.at();
    const assigned = new Set((here?.system.departments ?? []).map((d) => d.quickKey).filter((q): q is string => q !== undefined).map((q) => String(Number(q) % 10)));
    return this.qkRow(assigned, here?.department?.quickKey === undefined ? undefined : String(Number(here.department.quickKey) % 10));
  }

  private scanScreenLines(): Line[] {
    const here = this.at();
    const trunk = here?.system.type !== "Conventional";
    const chan = here?.channel;
    const status = this.receiving && chan ? chan.name : trunk ? "ID Scanning..." : "Scanning...";
    const freq = trunk ? (here?.site?.frequencies[0] ?? "   0.000000") : (chan?.frequency ?? "0.0000");
    const lines = scanLines({
      clock: new Date(this.clock()),
      fqk: this.fqkRow(),
      sqk: this.sqkRow(),
      dqk: this.dqkRow(),
      volume: this.volume,
      squelch: this.squelch,
      tag: "--.--.---",
      system: here?.system.name ?? "",
      list: here?.list.name ?? "",
      department: here?.department?.name ?? "",
      site: here?.site?.name ?? "",
      status,
      nac: trunk ? here?.site?.nac : undefined,
      frequency: trunk ? ` ${Number(freq).toFixed(6).padStart(10)}` : ` ${Number(freq).toFixed(6).padStart(10)}`,
      systemType: here?.system.type ?? "",
      rssi: this.receiving ? "-101dBm" : "---     ",
      noise: String(12000 + Math.floor(this.random() * 20000)),
      meter: this.receiving ? "\x8b\x8c\x8d" : "",
      icons: "\x1a\x1b",
      knob: this.knob ? { kind: this.knob, level: this.knob === "volume" ? this.volume : this.squelch, battery: this.scenario.settings.battery ?? "BATT 4.18V" } : undefined,
    });
    return lines;
  }

  sts(): string {
    if (this.programMode) return renderSts([{ text: "Remote Mode", large: true }, { text: "Keypad Lock", large: true }, ...Array.from({ length: 8 }, () => ({ text: "", large: true }))], STS_TAIL);
    if (this.menu.open) {
      const l = this.menu.level;
      if (l?.input) {
        const value = l.input.text;
        const added = l.node.input?.addedInformation ?? "";
        return renderSts(inputLines(this.menu.title, value, l.input.fresh ? 0 : value.length, added), STS_TAIL);
      }
      if (l && (l.node.type === "info" || l.node.type === "prompt")) {
        return renderSts([{ text: this.menu.title, style: "_".repeat(24), large: true }, ...((l.node.notes ?? []).slice(0, 8).map((n) => ({ text: n, large: true })) as Line[]), { text: "Press Any Key", large: true }].slice(0, 10), STS_TAIL);
      }
      const entries = l?.entries.map((e) => (e.value !== undefined ? `${e.name.padEnd(20).slice(0, 20)}:${e.value}` : e.name)) ?? [];
      return renderSts(menuLines(this.menu.title, entries, l?.cursor ?? 0), STS_TAIL);
    }
    if (this.quickKeyNav) {
      return renderSts([{ text: "Quick Key Navigation", style: "_".repeat(24), large: true }, { text: this.quickKeyNav.digits, style: " ".repeat(this.quickKeyNav.digits.length) + "*", large: true }, ...Array.from({ length: 8 }, () => ({ text: "", large: true }))], STS_TAIL);
    }
    if (this.popup) return renderSts(popupLines(this.popup[0] ?? "", this.popup[1] ?? ""), ["1", "1", "0", "0", "", "", "0", "OFF", "3"]);
    return renderSts(this.scanScreenLines(), STS_TAIL);
  }

  private gsiContext(): GsiContext {
    if (this.menu.open) return { mode: "Menu tree", screen: this.menu.level?.input ? "menu_input" : "menu_selection", dualWatch: { pri: "Off", cc: "Off", wx: "Off" }, property: this.property(), menuIndex: this.menu.depth };
    const here = this.at();
    const trunk = here?.system.type !== "Conventional";
    const held = this.holds.channel;
    const mode = trunk ? (held ? "Trunk Scan Hold" : "Trunk Scan") : held ? "Scan Hold" : "Scan Mode";
    const screen = trunk ? "trunk_scan" : "conventional_scan";
    const dbCounter = this.scenario.databaseCounter ?? 0;
    const ctx: GsiContext = {
      mode,
      screen,
      list: here ? { name: here.list.name, index: this.pos.list, qKey: here.list.quickKey ?? "None", nTag: here.list.numberTag ?? "None", dbCounter } : undefined,
      system: here ? { name: here.system.name, index: this.indexOf("system", here.system), type: here.system.type, qKey: here.system.quickKey ?? "None", nTag: here.system.numberTag ?? "None", hold: this.holds.system, avoid: "Off" } : undefined,
      dualWatch: { pri: "Off", cc: this.closeCall === "Off" ? "Off" : this.closeCall === "CC DND" ? "DND" : "PRI", wx: "Off" },
      property: this.property(),
      popup: this.popup ?? undefined,
    };
    if (here && trunk) {
      ctx.department = this.receiving && here.department ? { name: here.department.name, index: this.indexOf("department", here.department), qKey: "None", hold: this.holds.department, avoid: "Off" } : { index: UNNAMED, qKey: "None", hold: this.holds.department, avoid: "Off" };
      ctx.tgid = this.receiving && here.channel ? { index: this.indexOf("channel", here.channel), tgid: `TGID:${here.channel.tgid ?? ""}`, name: here.channel.name, hold: this.holds.channel, nTag: "None" } : { index: UNNAMED, tgid: "TGID: ---", hold: this.holds.channel, nTag: "None" };
      if (here.site) ctx.site = { name: here.site.name, index: this.indexOf("site", here.site), qKey: "None", hold: this.holds.site, mod: "NFM" };
      if (here.site) ctx.siteFrequency = { freq: Number(here.site.frequencies[0] ?? "0").toFixed(6).padStart(10), nac: here.site.nac ?? "0", search: here.site.nacSearch === true };
      // Measured on the owner's radio: a site hold puts "SITE HOLD" in InfoArea1 (captures/live-gsi.bin).
      // The texts for the other holds have not been captured yet; they stay out until they are.
      if (this.holds.site) ctx.infoArea1 = "SITE HOLD";
      ctx.overwrite = this.receiving ? undefined : here.site?.nacSearch ? "ID Searching..." : "ID Scanning...";
    } else if (here) {
      ctx.department = here.department ? { name: here.department.name, index: this.indexOf("department", here.department), qKey: "None", hold: this.holds.department, avoid: "Off" } : { index: UNNAMED, qKey: "None", hold: this.holds.department, avoid: "Off" };
      if (here.channel) ctx.conv = { name: here.channel.name, index: this.indexOf("channel", here.channel), freq: ` ${Number(here.channel.frequency ?? "0").toFixed(6).padStart(10)}MHz`, mod: here.channel.modulation ?? "NFM", hold: this.holds.channel, nTag: "None", avoid: "Off" };
    }
    return ctx;
  }

  private property(): GsiContext["property"] {
    return { F: this.func ? "On" : "Off", VOL: this.volume, SQL: this.squelch, Sig: this.receiving ? 3 : 0, Att: this.attenuator ? "On" : "Off", Rec: this.recording ? "On" : "Off", KeyLock: "Off", P25Status: this.receiving ? "Data" : "None", Mute: "Mute", Backlight: this.backlight, A_Led: "Off", Dir: this.dir, Rssi: this.receiving ? "-101" : "-999" };
  }

  /** GSI trails the screen by gsiLagMs: within that window the previous context is reported. */
  gsi(): string {
    const ctx = this.gsiContext();
    const now = this.clock();
    if (this.timing.gsiLagMs > 0 && this.lastGsiContext && now - this.screenChangedAt < this.timing.gsiLagMs) return xmlReply("GSI", renderGsi(this.lastGsiContext));
    this.lastGsiContext = ctx;
    return xmlReply("GSI", renderGsi(ctx));
  }

  msi(): string {
    if (!this.menu.open || this.quickKeyNav) return xmlReply("MSI", MSI_TYPE_ERROR);
    const l = this.menu.level;
    // Information pages and prompts ("Press Any Key") are screens MSI cannot describe.
    if (!l || l.node.type === "info" || l.node.type === "prompt") return xmlReply("MSI", MSI_TYPE_ERROR);
    const now = this.clock();
    if (this.timing.msiLagMs > 0 && this.lastMenuSnapshot && now - this.lastMenuSnapshot.at < this.timing.msiLagMs) return this.lastMenuSnapshot.msi;
    let document: string;
    if (l.input) document = renderMsiInput(this.menu.title, l.input.text, l.node.input?.maxLength ?? 16, l.node.input?.enableKeys ?? "0123456789", l.node.input?.addedInformation);
    else {
      const current = this.menu.current();
      const items = this.menu.listed().map((e) => ({ name: e.name, index: e.index, value: e.value }));
      const { page } = this.menu.nextPage();
      const value = current ? (current.value !== undefined ? `${current.name.padEnd(20).slice(0, 20)}:${current.value}` : current.name) : "";
      document = renderMsiSelect(this.menu.title, value, current?.index ?? 0, items, page);
    }
    return xmlReply("MSI", document);
  }

  private glt(kind: string, parent: string | undefined): string | null {
    const rows: string[] = [];
    const lists = this.scenario.lists;
    switch (kind) {
      case "FL":
        lists.forEach((l, i) => rows.push(`<FL Index="${i}" Name="${esc(l.name)}" Monitor="${(l.quickKey !== undefined ? this.quickKeys.get(l.quickKey) === "on" : l.monitor) ? "On" : "Off"}" Q_Key="${l.quickKey ?? "None"}" N_Tag="${l.numberTag ?? "None"}" />`));
        break;
      case "SYS": {
        const list = lists[Number(parent ?? 0)];
        for (const s of list?.systems ?? []) rows.push(`<SYS Index="${this.indexOf("system", s)}" Name="${esc(s.name)}" Avoid="Off" SystemType="${esc(s.type)}" Q_Key="${s.quickKey ?? "None"}" N_Tag="${s.numberTag ?? "None"}" />`);
        break;
      }
      case "DEPT":
      case "SITE": {
        const system = lists.flatMap((l) => l.systems).find((x) => this.indexOf("system", x) === Number(parent));
        if (kind === "DEPT") for (const d of system?.departments ?? []) rows.push(`<DEPT Index="${this.indexOf("department", d)}" Name="${esc(d.name)}" Avoid="Off" Q_Key="None" />`);
        else for (const x of system?.sites ?? []) rows.push(`<SITE Index="${this.indexOf("site", x)}" Name="${esc(x.name)}" Avoid="Off" Q_Key="None" />`);
        break;
      }
      case "SFREQ": {
        const site = lists.flatMap((l) => l.systems.flatMap((x) => x.sites ?? [])).find((x) => this.indexOf("site", x) === Number(parent));
        (site?.frequencies ?? []).forEach((f, i) => rows.push(`<SFREQ Index="${600 + i}" Freq="${Number(f).toFixed(6)}MHz" />`));
        break;
      }
      case "CFREQ":
      case "TGID": {
        const dept = lists.flatMap((l) => l.systems.flatMap((x) => x.departments)).find((d) => this.indexOf("department", d) === Number(parent));
        for (const c of dept?.channels ?? []) rows.push(kind === "TGID" ? `<TGID Index="${this.indexOf("channel", c)}" Name="${esc(c.name)}" Avoid="Off" TGID="${esc(c.tgid ?? "")}" N_Tag="None" />` : `<CFREQ Index="${this.indexOf("channel", c)}" Name="${esc(c.name)}" Avoid="Off" Freq="${esc(c.frequency ?? "")}MHz" Mod="${c.modulation ?? "NFM"}" N_Tag="None" />`);
        break;
      }
      default:
        return null;
    }
    const pages = Math.max(1, Math.ceil(rows.length / 20));
    return Array.from({ length: pages }, (_, p) => xmlReply("GLT", renderGlt(rows, p))).join("\r");
  }

  // Keys --------------------------------------------------------------------------------------------

  private flash(lines: string[], ms = this.timing.popupMs): void {
    this.popup = lines;
    if (this.popupHandle) this.timers.clearTimeout(this.popupHandle);
    this.popupHandle = this.timers.setTimeout(() => {
      this.popup = null;
      this.touch();
    }, ms);
    this.touch();
  }

  private lightFunc(): void {
    this.func = true;
    if (this.funcHandle) this.timers.clearTimeout(this.funcHandle);
    this.funcHandle = this.timers.setTimeout(() => {
      this.func = false;
      this.touch();
    }, this.timing.funcMs);
    this.touch();
  }

  private armKnob(): void {
    if (this.knobHandle) this.timers.clearTimeout(this.knobHandle);
    this.knobHandle = this.knob
      ? this.timers.setTimeout(() => {
          this.knob = null;
          this.touch();
        }, this.timing.knobIdleMs)
      : null;
  }

  press(key: string, mode = "P"): void {
    if (mode === "R") return; // a release ends a hold-down; the press already happened
    // A popup swallows the next key.
    if (this.popup) {
      this.popup = null;
      if (this.popupHandle) this.timers.clearTimeout(this.popupHandle);
      this.touch();
      return;
    }
    const func = this.func;
    if (key !== "F" && func) {
      this.func = false;
      if (this.funcHandle) this.timers.clearTimeout(this.funcHandle);
    }
    if (this.menu.open) { this.menuKey(key); return; }
    if (this.quickKeyNav) { this.quickKeyNavKey(key); return; }
    switch (key) {
      case "F":
        this.lightFunc();
        return;
      case "M":
        this.knob = null;
        this.menu.openMnu("TOP");
        this.touch();
        return;
      case "^":
        this.knob = func ? "squelch" : this.knob ? null : "volume";
        this.armKnob();
        this.touch();
        return;
      case ">":
      case "<":
        if (this.knob) {
          const step = key === ">" ? 1 : -1;
          if (this.knob === "volume") this.volume = Math.max(0, Math.min(15, this.volume + step));
          else this.squelch = Math.max(0, Math.min(15, this.squelch + step));
          this.armKnob();
        } else {
          this.dir = key === ">" ? "Up" : "Down";
          if (this.holds.channel || this.holds.department) this.step();
        }
        this.touch();
        return;
      case "V":
        this.backlight = this.backlight ? 0 : 100;
        this.touch();
        return;
      case "A":
        if (func) {
          this.closeCall = this.closeCall === "Off" ? "CC Priority" : this.closeCall === "CC Priority" ? "CC DND" : "Off";
          this.flash(["Close Call", this.closeCall === "Off" ? "CC Off" : this.closeCall]);
          return;
        }
        this.holds.system = !this.holds.system;
        this.flash([`System Hold ${this.holds.system ? "On" : "Off"}`, ""]);
        return;
      case "B":
        if (func) {
          this.holds.site = !this.holds.site;
          this.flash([`Site Hold ${this.holds.site ? "On" : "Off"}`, ""]);
          return;
        }
        this.holds.department = !this.holds.department;
        this.flash([`Department Hold ${this.holds.department ? "On" : "Off"}`, ""]);
        return;
      case "C":
        this.holds.channel = !this.holds.channel;
        this.flash([`Channel Hold ${this.holds.channel ? "On" : "Off"}`, ""]);
        return;
      case "4":
        if (func) {
          this.attenuator = !this.attenuator;
          this.flash(["Attenuator", this.attenuator ? "On" : "Off"]);
          return;
        }
        this.quickKeyNav = { digits: key };
        this.touch();
        return;
      case "Y":
        if (func) {
          this.recording = !this.recording;
          this.flash([this.recording ? "Recording Started" : "Recording Stopped", ""]);
          return;
        }
        this.flash(["Nothing to Replay", ""]);
        return;
      case "L":
        this.flash(["Avoid", "Temporary Avoid"]);
        return;
      default:
        if (/^\d$/.test(key)) {
          this.quickKeyNav = { digits: key };
          this.touch();
        }
    }
  }

  /** Quick Key Navigation: digits build a quick key 1-99, E takes it and toggles the list, Menu or Avoid leaves. */
  private quickKeyNavKey(key: string): void {
    const nav = this.quickKeyNav;
    if (!nav) return;
    if (/^\d$/.test(key) && nav.digits.length < 2) {
      nav.digits += key;
      this.touch();
      return;
    }
    if (key === "E") {
      const qk = String(Number(nav.digits));
      const state = this.quickKeys.get(qk);
      if (state !== undefined) {
        const next = state === "on" ? "off" : "on";
        this.quickKeys.set(qk, next);
        this.quickKeyNav = null;
        this.pos = this.firstPosition();
        this.loadingUntil = this.clock() + this.timing.listLoadMs;
        this.flash(["Quick Key", `${qk.padStart(2, "0")}=${next.toUpperCase()}`]);
      }
      return;
    }
    if (key === "M" || key === "L" || key === "A") {
      this.quickKeyNav = null;
      this.touch();
    }
  }

  private menuKey(key: string): void {
    const l = this.menu.level;
    if (l?.input) {
      const r = this.menu.inputKey(key);
      if (r !== "nothing" || key === "A" || key === "L") {
        if (key === "A" || key === "L") this.menu.close();
        this.menuChanged();
      }
      return;
    }
    if (l && (l.node.type === "info" || l.node.type === "prompt")) {
      // Press Any Key leaves the info screen back to its parent.
      this.menu.back();
      this.menuChanged();
      return;
    }
    switch (key) {
      case ">":
        this.menu.turn(1);
        break;
      case "<":
        this.menu.turn(-1);
        break;
      case "E":
      case "^":
        this.enterMenuEntry();
        break;
      case "M":
        this.menu.back();
        break;
      case "A":
      case "L":
        this.menu.close();
        break;
      default:
        return;
    }
    this.menuChanged();
  }

  private enterMenuEntry(): void {
    const l = this.menu.level;
    const entry = this.menu.current();
    const result = this.menu.enter();
    if (result === "flipped" && l?.node.type === "instance-list" && l.node.instanceOf === "favorites-list" && entry) {
      const list = this.scenario.lists.find((x) => x.name === entry.name);
      if (list) {
        const on = entry.value === "On";
        if (list.quickKey !== undefined) this.quickKeys.set(list.quickKey, on ? "on" : "off");
        else list.monitor = on;
        this.loadingUntil = this.clock() + this.timing.listLoadMs;
      }
    }
  }

  private menuChanged(): void {
    this.lastMenuSnapshot = this.lastMenuSnapshot && this.menu.open ? { ...this.lastMenuSnapshot, at: this.clock() } : null;
    this.touch();
  }

  // Commands ------------------------------------------------------------------------------------------

  /** One command line (without its CR) to one reply (without its CR), or null for silence. */
  reply(line: string): string | null {
    if (this.wedged) return null;
    if (line.length + 1 > RECEIVE_BUFFER) {
      if (line.length + 1 === RECEIVE_BUFFER + 1) {
        this.wedged = true;
        return null;
      }
      return "ERR";
    }
    this.log.push(line);
    if (this.log.length > 500) this.log.shift();
    if (this.loadingUntil && this.clock() < this.loadingUntil) return null; // loading a list: nothing answers
    this.loadingUntil = 0;
    const [name = "", ...args] = line.split(",");
    const inMenu = this.menu.open;
    switch (name) {
      case "MDL":
        return "MDL,SDS100";
      case "VER":
        return `VER,${this.scenario.firmware}`;
      case "VOL":
      case "SQL": {
        if (args.length > 1) return "ERR";
        if (args.length === 1) {
          const n = Number(args[0]);
          const v = Number.isInteger(n) ? Math.max(0, Math.min(15, n)) : 0; // the radio coerces garbage
          if (name === "VOL") this.volume = v;
          else this.squelch = v;
          this.touch();
          return `${name},OK`;
        }
        return `${name},${name === "VOL" ? this.volume : this.squelch}`;
      }
      case "STS":
      case "PST":
        return this.sts();
      case "GST":
      case "GS2":
        return this.sts().replace(/^STS/, name) + ",,,";
      case "GSI":
        return this.gsi();
      case "MSI":
        return args.length ? "ERR" : this.msi();
      case "KEY": {
        if (args.length !== 2) return "ERR";
        const [key = "", mode = "P"] = args;
        if (key.length !== 1) return "KEY,ERR";
        this.press(key, mode);
        return "KEY,OK";
      }
      case "MNU": {
        if (args.length !== 2) return "ERR";
        if (this.programMode) return "MNU,NG";
        if (!this.menu.openMnu(args[0] ?? "TOP")) this.menu.openMnu("TOP"); // an unknown id is accepted
        this.popup = null;
        this.knob = null;
        this.menuChanged();
        return "MNU,OK";
      }
      case "MSV": {
        if (args.length !== 2) return "ERR";
        if (!inMenu) return "MSV,NG";
        const value = args[1] ?? "";
        if (this.menu.level?.input) this.menu.setText(value.replaceAll("\t", ","));
        else if (/^\d+$/.test(value)) {
          const entry = this.menu.level?.entries.find((e) => e.index === Number(value));
          if (entry) {
            const l = this.menu.level;
            this.menu.chooseIndex(Number(value));
            if (l?.node.type === "instance-list" && l.node.instanceOf === "favorites-list" && entry.node.type === "onoff-row") {
              const list = this.scenario.lists.find((x) => x.name === entry.name);
              if (list) {
                const on = entry.value === "On";
                if (list.quickKey !== undefined) this.quickKeys.set(list.quickKey, on ? "on" : "off");
                else list.monitor = on;
                this.loadingUntil = this.clock() + this.timing.listLoadMs;
                this.menuChanged();
                return null; // answered only when the load finishes
              }
            }
          }
        }
        this.menuChanged();
        return "MSV,OK";
      }
      case "MSB": {
        if (args.length !== 2) return "ERR";
        if (!inMenu) return "MSB,NG";
        const l = this.menu.level;
        if (args[1] === "RETURN_PREVOUS_MODE" || (l && (l.node.type === "info" || l.node.type === "prompt"))) this.menu.close();
        else this.menu.back();
        this.menuChanged();
        return "MSB,OK";
      }
      case "JPM": {
        if (args.length !== 2) return "ERR";
        this.menu.close();
        this.holds = { system: false, department: false, site: false, channel: false };
        this.touch();
        return "JPM,OK";
      }
      case "FQK":
      case "SQK":
      case "DQK": {
        if (inMenu) return `${name},NG`;
        const prefix = name === "FQK" ? 0 : name === "SQK" ? 1 : 2;
        if (args.length === prefix) {
          const states = Array.from({ length: 100 }, (_, i) => {
            if (name !== "FQK") return "0";
            const s = this.quickKeys.get(String(i));
            return s === undefined ? "0" : s === "on" ? "2" : "1";
          });
          return [name, ...states].join(",");
        }
        if (args.length === prefix + 100) {
          if (name === "FQK") args.forEach((s, i) => {
            if (s === "1" || s === "2") {
              if (this.quickKeys.has(String(i))) this.quickKeys.set(String(i), s === "2" ? "on" : "off");
            }
          });
          return `${name},OK`;
        }
        return "ERR";
      }
      case "SVC":
        if (inMenu) return "ERR";
        if (args.length === 0) return ["SVC", ...this.services].join(",");
        if (args.length === 47) {
          this.services = args.map((a) => (a === "1" ? "1" : "0"));
          return "SVC,OK";
        }
        return "ERR";
      case "URC":
        if (args.length === 0) return `URC,${this.recording ? 1 : 0}`;
        if (args.length === 1) {
          this.recording = args[0] === "1";
          return "URC,OK";
        }
        return "ERR";
      case "GLT": {
        if (args.length < 1 || args.length > 2) return "ERR";
        const doc = this.glt(args[0] ?? "", args[1]);
        return doc ?? this.glt("FL", undefined); // an unknown kind answers the favorites list
      }
      case "HLD":
        if (args.length !== 3) return "ERR";
        if (args[0] === "SYS") this.holds.system = true;
        else if (args[0] === "DEPT") this.holds.department = true;
        else if (args[0] === "SITE") this.holds.site = true;
        else if (args[0] === "CFREQ" || args[0] === "TGID") this.holds.channel = true;
        this.touch();
        return "HLD,OK";
      case "NXT":
      case "PRV":
        if (args.length !== 4) return "ERR";
        this.dir = name === "NXT" ? "Up" : "Down";
        this.step();
        this.touch();
        return `${name},OK`;
      case "AVD":
        return args.length === 4 ? "AVD,OK" : "ERR";
      case "QSH":
        if (args.length !== 1) return "ERR";
        return inMenu ? "QSH,NG" : "QSH,OK";
      case "JNT":
        return args.length === 3 ? "JNT,OK" : "ERR";
      case "DTM": {
        if (args.length === 0) {
          const d = new Date(this.clock());
          const p = (n: number, w = 2) => String(n).padStart(w, "0");
          return `DTM,1,${d.getFullYear()},${p(d.getMonth() + 1)},${p(d.getDate())},${p(d.getHours())},${p(d.getMinutes())},${p(d.getSeconds())},1`;
        }
        return args.length === 7 ? "DTM,OK" : "ERR";
      }
      case "LCR":
        if (args.length === 0) return "LCR,0.000000,0.000000,10.0";
        return args.length === 3 ? "LCR,OK" : "ERR";
      case "GCS":
        return "GCS,ERR";
      case "KAL":
      case "PSI":
      case "PWF":
        return null;
      case "POF":
        return "POF,OK";
      case "ALV":
        return "ALV,OK";
      case "PWR":
        return `PWR,${this.receiving ? "-101" : "-999"},${(this.at()?.channel?.frequency ?? "0").replace(".", "").padStart(8, "0")}`;
      case "GLG":
        return this.receiving ? `GLG,${this.at()?.channel?.frequency ?? ""},NFM,0,${this.at()?.system.name ?? ""},${this.at()?.department?.name ?? ""},${this.at()?.channel?.name ?? ""},1,0,,,NONE` : "GLG,,,,,,,,,,,,";
      case "PRG":
        if (inMenu) return "PRG,NG";
        this.programMode = true;
        this.touch();
        return "PRG,OK";
      case "EPG":
        return "ERR";
      case "DIR":
      case "FPR":
      case "FRX":
      case "FTX":
        return `${name},NG`;
      case "MSM":
        return "MSM,OK";
      case "ESN":
        return `ESN,${"0".repeat(14)},113,1`; // the emulator has no serial number
      case "AST":
        return args.length >= 1 ? (args[0] === "SYSTEM_STATUS" ? "AST,OK" : null) : "ERR";
      case "APR":
        return args.length === 1 ? "APR,OK" : "ERR";
      case "GWF":
        return args.length === 2 ? ["GWF", ...Array.from({ length: 240 }, () => Math.floor(this.random() * 256).toString(16).padStart(2, "0")), ""].join(",") : "ERR";
      case "GW2":
        return "GW2,ERR";
      default:
        return "ERR";
    }
  }

  /** Resets to the scenario's starting state; keeps nothing. */
  reset(): void {
    this.stop();
    this.menu.close();
    this.settings.clear();
    this.holds = { system: false, department: false, site: false, channel: false };
    this.popup = null;
    this.func = false;
    this.knob = null;
    this.programMode = false;
    this.wedged = false;
    this.quickKeyNav = null;
    this.loadingUntil = 0;
    this.pos = this.firstPosition();
    this.volume = this.scenario.settings.volume;
    this.squelch = this.scenario.settings.squelch;
    this.lastGsiContext = null;
    this.lastMenuSnapshot = null;
    this.sweep();
    this.touch();
  }

  snapshot(): Record<string, unknown> {
    return structuredClone({ volume: this.volume, squelch: this.squelch, backlight: this.backlight, holds: this.holds, pos: this.pos, dir: this.dir, quickKeys: [...this.quickKeys], settings: [...this.settings], recording: this.recording, closeCall: this.closeCall, attenuator: this.attenuator, menuPath: this.menu.path() });
  }

  restore(state: Record<string, unknown>): void {
    const s = state as ReturnType<EmulatedRadio["snapshot"]> & { holds: EmulatedRadio["holds"]; pos: Position; quickKeys: [string, "on" | "off"][]; settings: [string, string][] };
    this.volume = Number(s.volume);
    this.squelch = Number(s.squelch);
    this.backlight = Number(s.backlight);
    this.holds = { ...s.holds };
    this.pos = { ...s.pos };
    this.dir = s.dir as "Up" | "Down";
    this.quickKeys = new Map(s.quickKeys);
    this.settings.clear();
    for (const [k, v] of s.settings) this.settings.set(k, v);
    this.recording = Boolean(s.recording);
    this.closeCall = String(s.closeCall);
    this.attenuator = Boolean(s.attenuator);
    this.touch();
  }

  /** Clears every timer. */
  stop(): void {
    for (const h of [this.popupHandle, this.funcHandle, this.knobHandle, this.sweepHandle, ...this.timersHeld]) if (h) this.timers.clearTimeout(h);
    this.popupHandle = this.funcHandle = this.knobHandle = this.sweepHandle = null;
    this.timersHeld = [];
  }
}
