/**
 * The menu engine: walks the menu tree from the data package the way the radio does. The knob
 * moves a cursor that wraps; E or a push goes into a submenu, takes a value, flips an On/Off row
 * or opens an entry; Menu goes up one level with the cursor on the entry it came from, and from
 * the main menu back to scanning; soft key 1 and Avoid leave altogether. Value lists remember the
 * choice and reopen on it; number entry follows MaxLength and EnableKeys with the first digit
 * replacing the shown value, `.` deleting, E taking and Menu cancelling. Items hidden from MSI
 * are on screen but left out of the listing; MSV with their index still works. Levels whose
 * entries are the owner's objects are filled from the scenario.
 */
import type { MenuNode, MenuTree } from "../data/types.js";
import type { Scenario, ScenarioCustomSearch, ScenarioDepartment, ScenarioList, ScenarioSite, ScenarioSystem } from "./scenario.js";

export interface MenuLevel {
  node: MenuNode;
  /** Where this level's setting lives: the ancestors' names and its own, joined. */
  key: string;
  /** The entries as shown, in order, with the tree node behind each (an instance has a synthetic node). */
  entries: { name: string; node: MenuNode; value?: string | undefined; hidden: boolean; index: number; instanceOf?: string | undefined }[];
  cursor: number;
  /** The MSI page the next read returns: each read moves on and wraps; any key starts again at 0. */
  page: number;
  /** The owner's object this level is about (a favorites list, a system, ...), when entered through one. */
  instance?: { kind: string; name: string } | undefined;
  /** A `Confirm?` or `Confirm Delete?` screen: E or the knob push runs it (after the screen closes), any other key goes back. */
  confirm?: { lines: string[]; run: () => void } | undefined;
  /** A number entry that makes something (Input TGID, Input Frequency): the text taken is handed here. */
  onTake?: ((text: string) => void) | undefined;
  /** For number entry. */
  input?: { text: string; fresh: boolean } | undefined;
  /**
   * A prompt that is one step of a sequence (Set Date asks the year, then the month, then the day). In a
   * chain the earlier steps stay below it, so Menu goes back one step (Edit Srch Limit: the upper limit
   * goes back to the lower, measured 2026-10-03).
   */
  sequence?: { steps: MenuNode[]; at: number; chain?: boolean } | undefined;
}

export interface MenuEngineOptions {
  tree: MenuTree;
  scenario: Scenario;
  /** The current value of a setting by its node path, for value lists and On/Off rows. */
  settings: Map<string, string>;
  /** The On/Off value of an owner-object row (a favorites list in Select Lists to Monitor), from the radio's state. */
  instanceValue?: (kind: string, name: string) => string | undefined;
  /** An action the radio itself carries out (Set All Lists On/Off); true when it did. */
  onAction?: (name: string) => boolean;
  /**
   * Set Quick Key Status: the 100 rows, `00:<name>` On or Off, `01:-----` --- where no list (or, under
   * a favorites list, no system) has the key (BCDx36HP Menu Tree Spec V1.07); `list` names the favorites
   * list for its systems' keys. `onQuickKey` turns one on or off.
   */
  quickKeyRows?: (list?: string) => { name: string; value: string }[];
  onQuickKey?: (key: string, on: boolean, list?: string) => void;
}

const INFO_TYPES = new Set(["info", "prompt"]);
/** The text entries that name the object they sit under. */
const NAME_ENTRIES = new Set(["Rename", "Edit Name"]);
/** Edit Name as measured: 64 characters of letters, digits, ASCII punctuation and space (SDS100-BEHAVIOR.md 5). */
const NAME_INPUT = { maxLength: 64, enableKeys: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz1234567890[\\]^_`{|}~!\"#$%&'()*+,-./:;<=>?@ " };
/**
 * The menus of a P25 trunked system's objects as measured on the owner's SDS100 (SDS100-BEHAVIOR.md 5).
 * The tree merges every system type's entries; for P25 these are what the radio lists, in its order.
 */
const P25_MENUS: Record<string, string[]> = {
  site: ["Edit Name", "Set Site Quick Key", "Edit Band Plan", "Set Frequencies", "Set Attenuator", "Set Filter", "Set Avoid", "Set P25 NAC Option", "Set Location Information", "Delete Site", "New Site"],
  department: ["Edit Name", "Set Department Quick Key", "Edit Channel", "Set Location Information", "Set Avoid", "Delete Department", "New Department"],
  channel: ["Edit Name", "Edit TGID", "Set Channel Number Tag", "Set Service Type", "Set Delay Time", "Set Priority", "Set Alert", "Set Avoid", "Volume Offset", "Delete Channel", "New Channel"],
  "site-frequency": ["Edit Frequency", "Delete Frequency", "New Frequency"],
};
/** The channel alert menus and the channel field each one sets. */
const ALERT_FIELDS: Record<string, "alertTone" | "alertVolume" | "alertColor" | "alertPattern"> = {
  "Set Alert Tone": "alertTone",
  "Set Level": "alertVolume",
  "Set Alert Light": "alertColor",
  "Set Pattern": "alertPattern",
};
/** A custom search's settings, stored on the search (Search for... > Edit Custom > Custom n). */
const SEARCH_FIELDS: Record<string, keyof Omit<ScenarioCustomSearch, "name">> = {
  "Set Lower Limit": "lower",
  "Set Upper Limit": "upper",
  "Set Delay Time": "delay",
  "Set Modulation": "modulation",
  "Set Attenuator": "attenuator",
  "Set Step": "step",
  "Digital Waiting Time": "digitalWait",
  "Set Hold Time": "holdTime",
};
/** The search limits' entry, as measured: 11 characters, the unit right of the value. */
const LIMIT_INPUT = { maxLength: 11, addedInformation: "           (MHz)", enableKeys: "0123456789." };
/**
 * What a screen, mode or action the emulator does not emulate opens (the owner, 2026-10-03): a menu level
 * named after it with this one row, which does nothing; Menu goes back.
 */
export const CONNECT_ROW = "Connect your scanner to use this";
const connectLevel = (name: string): MenuNode => ({
  name,
  type: "menu",
  effect: "reversible",
  crawlSafe: true,
  sources: [],
  children: [{ name: CONNECT_ROW, type: "action", effect: "reversible", crawlSafe: true, sources: [] }],
});
/** Entries the radio draws but leaves out of MSI (SDS100-BEHAVIOR.md 4.4). */
const HIDDEN_FROM_MSI = new Set(["Analyze", "Review Avoids", "Edit Band Plan"]);
/** A site frequency as the radio names it: ` 851.012500MHz`. */
export const frequencyName = (mhz: string): string => `${Number(mhz).toFixed(6).padStart(11)}MHz`;
const action = (name: string): MenuNode => ({ name, type: "action", effect: "destructive", crawlSafe: false, sources: [] });

export class MenuEngine {
  readonly tree: MenuTree;
  readonly scenario: Scenario;
  readonly settings: Map<string, string>;
  private readonly instanceValue: (kind: string, name: string) => string | undefined;
  private readonly onAction: (name: string) => boolean;
  private readonly quickKeyRows: (list?: string) => { name: string; value: string }[];
  private readonly onQuickKey: (key: string, on: boolean, list?: string) => void;
  private stack: MenuLevel[] = [];

  constructor(options: MenuEngineOptions) {
    this.tree = options.tree;
    this.scenario = options.scenario;
    this.settings = options.settings;
    this.instanceValue = options.instanceValue ?? (() => undefined);
    this.onAction = options.onAction ?? (() => false);
    this.quickKeyRows = options.quickKeyRows ?? (() => []);
    this.onQuickKey = options.onQuickKey ?? (() => undefined);
  }

  get open(): boolean {
    return this.stack.length > 0;
  }

  get level(): MenuLevel | null {
    return this.stack[this.stack.length - 1] ?? null;
  }

  get depth(): number {
    return this.stack.length;
  }

  /** The screen title: the node's title when it differs from its entry name. */
  get title(): string {
    const l = this.level;
    if (!l) return "";
    if (l.sequence) return l.node.title ?? l.node.name;
    return l.node.title ?? l.node.name;
  }

  path(): string {
    return this.stack.map((l) => l.node.name).join(" > ");
  }

  close(): void {
    this.stack = [];
  }

  /** Opens the main menu, or the level an MNU id names. */
  openMnu(id: string): boolean {
    const node = id === "TOP" ? this.tree.root : this.findMnu(this.tree.root, id);
    if (!node) return false;
    this.stack = [];
    this.push(node);
    return true;
  }

  private findMnu(node: MenuNode, id: string): MenuNode | null {
    if (node.mnu === id) return node;
    for (const c of node.children ?? []) {
      const f = this.findMnu(c, id);
      if (f) return f;
    }
    return null;
  }

  private push(node: MenuNode, sequence?: MenuLevel["sequence"], instance?: MenuLevel["instance"]): void {
    const key = [...this.stack.map((l) => l.node.name), node.name].join(" > ");
    const level: MenuLevel = { node, key, entries: [], cursor: 0, page: 0, sequence, instance };
    this.stack.push(level);
    level.entries = this.entriesOf(node, key);
    this.stack.pop();
    if (node.type === "value-list") {
      // a channel's alert opens on what the channel stores
      const alert = ALERT_FIELDS[node.name];
      const stored = alert ? this.resolve().channel?.[alert] : undefined;
      const shown = stored === undefined ? undefined : alert === "alertTone" ? (stored === "Off" ? "Off" : `Alert ${stored}`) : alert === "alertVolume" ? (stored === "Auto" ? "Auto" : `Level ${stored}`) : stored;
      const current = shown ?? this.searchValue(node.name) ?? this.settings.get(key) ?? node.default;
      const at = level.entries.findIndex((e) => e.name === current);
      level.cursor = at >= 0 ? at : 0;
    }
    if (node.type === "number" || node.type === "text") {
      const naming = NAME_ENTRIES.has(node.name) ? this.level?.instance?.name : undefined;
      if (naming !== undefined) level.node = { ...node, title: "Edit Name", input: NAME_INPUT };
      const limit = this.searchHere() && (node.name === "Set Lower Limit" || node.name === "Set Upper Limit");
      if (limit) level.node = { ...node, input: { ...node.input, ...LIMIT_INPUT } };
      level.input = { text: naming ?? this.searchValue(node.name) ?? this.settings.get(key) ?? node.default ?? "", fresh: true };
    }
    this.stack.push(level);
  }

  private entriesOf(node: MenuNode, key: string): MenuLevel["entries"] {
    const entries: MenuLevel["entries"] = [];
    let index = 0;
    const add = (name: string, child: MenuNode, value?: string, instanceOf?: string) => {
      entries.push({ name, node: child, value, hidden: child.hiddenFromMsi === true || HIDDEN_FROM_MSI.has(name), index: index++, instanceOf });
    };
    const rowValue = (name: string, child: MenuNode, kind?: string) => this.settings.get(`${key} > ${name}`) ?? (kind ? this.instanceValue(kind, name) : undefined) ?? child.default ?? "Off";
    if (node.type === "value-list") {
      // a search key's ranges name the custom searches as they are named now (assumed, not measured)
      const values = this.level?.instance?.kind === "search-key" ? [".", ...this.customSearches().map((c) => c.name), "Tone Out", "Close Call", "Waterfall"] : node.values;
      for (const v of values ?? []) add(v, { name: v, type: "action", effect: "setting", crawlSafe: false, sources: [] });
      return entries;
    }
    if (node.type === "onoff-list" && (node.title ?? node.name) === "Set Quick Key Status") {
      for (const row of this.quickKeyRows(this.through("favorites-list")))
        add(row.name, { name: row.name, type: "onoff-row", effect: "setting", crawlSafe: false, sources: [] }, row.value, "quick-key");
      return entries;
    }
    if (node.type === "instance-list") {
      // Fixed entries (Full Database, Search with Scan, New ...) sit before the owner's objects on the radio.
      const template = node.children?.find((c) => c.name === "{instance}");
      const kind = node.instanceOf ?? "";
      for (const c of node.children ?? []) if (c.name !== "{instance}") add(c.name, c, c.type === "onoff-row" ? rowValue(c.name, c) : undefined);
      for (const name of this.instances(kind)) {
        const child = template ? { ...template, name } : { name, type: "menu" as const, effect: "reversible" as const, crawlSafe: true, sources: [] };
        add(name, child, child.type === "onoff-row" ? rowValue(name, child, kind) : undefined, kind);
      }
      return entries;
    }
    const kind = this.level?.instance?.kind;
    const measured = kind && this.isP25() ? P25_MENUS[kind] : undefined;
    if (measured) {
      for (const name of measured) {
        const c = node.children?.find((x) => x.name === name) ?? action(name);
        if (c.type === "onoff-row") add(c.name, c, rowValue(c.name, c));
        else add(c.name, c);
      }
      return entries;
    }
    for (const c of node.children ?? []) {
      if (c.type === "onoff-row") add(c.name, c, rowValue(c.name, c));
      else add(c.name, c);
    }
    return entries;
  }

  /** The ten custom searches: the scenario's, else the radio's own Custom 0-9 with their defaults. */
  private customSearches(): ScenarioCustomSearch[] {
    this.scenario.customSearches ??= Array.from({ length: 10 }, (_, n) => ({ name: `Custom ${n}` }));
    return this.scenario.customSearches;
  }

  /** The custom search the menu came through, if any. */
  private searchHere(): ScenarioCustomSearch | undefined {
    const name = this.through("custom-search");
    return name === undefined ? undefined : this.customSearches().find((c) => c.name === name);
  }

  /** What the custom search the menu came through stores for an entry, if it is one of its settings. */
  private searchValue(entry: string): string | undefined {
    const field = SEARCH_FIELDS[entry];
    return field ? this.searchHere()?.[field] : undefined;
  }

  /** What the emulator does not emulate: a level with one row, connect the scanner. */
  private notEmulated(name: string): "entered" {
    this.push(connectLevel(name));
    return "entered";
  }

  /** Whether the system the menu came through is P25 trunked (the type whose menus were measured). */
  private isP25(): boolean {
    return /^P25 (Trunk|X2-TDMA)$/.test(this.resolve().system?.type ?? "");
  }

  /** The object of a kind the menu was entered through (the nearest one up the stack), by name. */
  private through(kind: string): string | undefined {
    for (const level of [...this.stack].reverse()) if (level.instance?.kind === kind) return level.instance.name;
    return undefined;
  }

  /**
   * The owner's objects a level lists, from the scenario: under a favorites list only its systems,
   * under a system only its sites and departments, under a department only its channels.
   */
  private instances(kind: string): string[] {
    const s = this.scenario;
    const listName = this.through("favorites-list");
    const lists = listName === undefined ? s.lists : s.lists.filter((l) => l.name === listName);
    const systemName = this.through("system");
    const systems = lists.flatMap((l) => l.systems).filter((x) => systemName === undefined || x.name === systemName);
    const departmentName = this.through("department");
    const departments = systems.flatMap((x) => x.departments).filter((d) => departmentName === undefined || d.name === departmentName);
    switch (kind) {
      case "favorites-list":
        return s.lists.map((l) => l.name);
      case "system":
        return systems.map((x) => x.name);
      case "site":
        return systems.flatMap((x) => (x.sites ?? []).map((y) => y.name));
      case "department":
        return departments.map((d) => d.name);
      case "channel":
        return departments.flatMap((d) => d.channels.map((c) => c.name));
      case "custom-search":
        return this.customSearches().map((c) => c.name);
      // fixed sets, as measured on the owner's radio
      case "search-key":
        return ["Search Key 1", "Search Key 2", "Search Key 3"];
      case "tone-out":
        return Array.from({ length: 32 }, (_, n) => `Tone-Out ${n}`);
      case "site-frequency": {
        const siteName = this.through("site");
        return systems.flatMap((x) => x.sites ?? []).filter((y) => siteName === undefined || y.name === siteName).flatMap((y) => y.frequencies.map(frequencyName));
      }
      default:
        return [];
    }
  }

  /** What the cursor is on. */
  current(): MenuLevel["entries"][number] | null {
    const l = this.level;
    return l ? (l.entries[l.cursor] ?? null) : null;
  }

  /** The knob: moves the cursor and wraps at both ends. */
  turn(step: 1 | -1): void {
    const l = this.level;
    if (!l?.entries.length) return;
    l.cursor = (l.cursor + step + l.entries.length) % l.entries.length;
    l.page = 0;
  }

  /** The entries MSI lists: hidden ones are left out; their index is skipped. */
  listed(): MenuLevel["entries"] {
    return (this.level?.entries ?? []).filter((e) => !e.hidden);
  }

  /** E or the knob push. Returns what happened, for the radio to react (a popup, leaving the menu, a load). */
  enter(): "entered" | "chosen" | "flipped" | "nothing" | "left" | "info" {
    const l = this.level;
    const e = this.current();
    if (!l || !e) return "nothing";
    if (e.name === CONNECT_ROW) return "nothing";
    if (l.node.type === "value-list") {
      // a channel's alert is stored on the channel in its favorites list, and the radio asks the second
      // half (Set Level after a tone, Set Pattern after a color) at once
      const alert = ALERT_FIELDS[l.node.name];
      const channel = alert ? this.resolve().channel : undefined;
      if (alert && channel) {
        channel[alert] = alert === "alertTone" ? (e.name === "Off" ? "Off" : e.name.replace(/^Alert /, "")) : alert === "alertVolume" ? e.name.replace(/^Level /, "") : e.name;
        this.settings.set(l.key, e.name);
        const next = l.node.children?.find((c) => c.type === "value-list");
        this.stack.pop();
        if (next && e.name !== "Off") this.push(next);
        return "chosen";
      }
      const field = SEARCH_FIELDS[l.node.name];
      const search = field ? this.searchHere() : undefined;
      if (field && search) {
        search[field] = e.name;
        this.settings.set(l.key, e.name);
        this.back();
        return "chosen";
      }
      if (l.node.name === "New System") {
        const type = e.name;
        this.prompt(["Confirm?", 'Yes="E" / No="."'], () => {
          this.stack.pop(); // Select System Type
          this.refresh();
          this.create("system", type);
        });
        return "info";
      }
      this.settings.set(l.key, e.name);
      this.back();
      return "chosen";
    }
    if (l.node.type === "number" || l.node.type === "text") return this.take();
    l.page = 0;
    if (e.node.type === "onoff-row") {
      if (/^-+$/.test(e.value ?? "")) return "nothing";
      const next = e.value === "On" ? "Off" : "On";
      e.value = next;
      if (e.instanceOf === "quick-key") this.onQuickKey(e.name.slice(0, 2), next === "On", this.through("favorites-list"));
      else this.settings.set(`${l.key} > ${e.name}`, next);
      return "flipped";
    }
    // Edit Srch Limit opens straight on the lower limit, then the upper (measured)
    const chained = e.node.type === "menu" && e.node.name === "Edit Srch Limit" ? (e.node.children ?? []).filter((c) => c.type === "number") : [];
    if (chained[0]) {
      this.push(chained[0], { steps: chained, at: 0, chain: true });
      return "entered";
    }
    if (e.node.type === "menu" || e.node.type === "value-list" || e.node.type === "number" || e.node.type === "text" || e.node.type === "instance-list" || e.node.type === "onoff-list" || e.node.type === "location") {
      this.push(e.node, undefined, e.instanceOf ? { kind: e.instanceOf, name: e.name } : undefined);
      return "entered";
    }
    // an information screen would show the radio's own data, which the emulator does not have
    if (e.node.type === "info") return this.notEmulated(e.name);
    if (INFO_TYPES.has(e.node.type)) {
      this.push(e.node);
      return "info";
    }
    if (e.node.type === "action") {
      const done = this.act(l, e);
      return done === "nothing" ? this.notEmulated(e.name) : done;
    }
    // a mode (Custom Search, Discovery, Waterfall, Weather Scan, ...) the emulator cannot run
    return this.notEmulated(e.name);
  }

  // The owner's objects, edited in memory --------------------------------------------------------

  /** The objects the menu was entered through, found in the scenario by name. */
  private resolve(): { list?: ScenarioList | undefined; system?: ScenarioSystem | undefined; site?: ScenarioSite | undefined; department?: ScenarioDepartment | undefined; channel?: ScenarioDepartment["channels"][number] | undefined } {
    const listName = this.through("favorites-list");
    const list = listName === undefined ? undefined : this.scenario.lists.find((x) => x.name === listName);
    const systemName = this.through("system");
    const system = systemName === undefined ? undefined : (list ? list.systems : this.scenario.lists.flatMap((x) => x.systems)).find((x) => x.name === systemName);
    const siteName = this.through("site");
    const site = siteName === undefined ? undefined : system?.sites?.find((x) => x.name === siteName);
    const departmentName = this.through("department");
    const department = departmentName === undefined ? undefined : system?.departments.find((x) => x.name === departmentName);
    const channelName = this.through("channel");
    const channel = channelName === undefined ? undefined : department?.channels.find((x) => x.name === channelName);
    return { list, system, site, department, channel };
  }

  /** The array an object of this kind lives in, under the objects the menu came through. */
  private siblings(kind: string): { name: string }[] | undefined {
    const at = this.resolve();
    switch (kind) {
      case "favorites-list":
        return this.scenario.lists;
      case "system":
        return at.list?.systems;
      case "site":
        if (at.system && !at.system.sites) at.system.sites = [];
        return at.system?.sites;
      case "department":
        return at.system?.departments;
      case "channel":
        return at.department?.channels;
      case "custom-search":
        return this.customSearches();
      default:
        return undefined;
    }
  }

  /** `FAVORITES 2`, `SYSTEM 0`, `SITE 0`, `DEPARTMENT 0`: the base and the lowest number not taken (SDS100-BEHAVIOR.md 5). */
  private numbered(base: string, taken: { name: string }[]): string {
    for (let n = 0; ; n++) if (!taken.some((x) => x.name === `${base} ${n}`)) return `${base} ${n}`;
  }

  /** Puts a new object on its level, points the cursor at it and opens it, as the radio does. */
  private openNew(kind: string, name: string): void {
    this.refresh();
    const l = this.level;
    if (!l) return;
    const at = l.entries.findIndex((e) => e.instanceOf === kind && e.name === name);
    if (at < 0) return;
    l.cursor = at;
    const entry = l.entries[at];
    if (entry && entry.node.type !== "onoff-row") this.push(entry.node, undefined, { kind, name });
  }

  /**
   * A new object on the current level (a `Select ...` list): a favorites list, a system of `type`, a
   * site or a department is made and opened at once (SDS100-BEHAVIOR.md 5).
   */
  private create(kind: string, type?: string): void {
    const into = this.siblings(kind);
    if (!into) return;
    const base = { "favorites-list": "FAVORITES", system: "SYSTEM", site: "SITE", department: "DEPARTMENT" }[kind];
    if (!base) return;
    const name = this.numbered(base, into);
    const made =
      kind === "favorites-list"
        ? { name, monitor: true, systems: [] }
        : kind === "system"
          ? { name, type: type ?? "Conventional", departments: [], ...(type === "Conventional" ? {} : { sites: [] }) }
          : kind === "site"
            ? { name, frequencies: [] }
            : { name, channels: [] };
    (into as object[]).push(made);
    this.openNew(kind, name);
  }

  /** A screen that asks: `lines` as the radio draws them; E runs `yes` once it has closed, any other key goes back. */
  private prompt(lines: string[], yes: () => void): void {
    const l = this.level;
    this.stack.push({ node: { name: lines[0] ?? "Confirm?", type: "prompt", effect: "destructive", crawlSafe: false, sources: [] }, key: `${l?.key ?? ""} > ${lines[0] ?? ""}`, entries: [], cursor: 0, page: 0, confirm: { lines, run: yes } });
  }

  /** A number entry that makes the object it names: Input TGID or Input Frequency, then the new object opens. */
  private entry(title: string, unit: string, enableKeys: string, make: (text: string) => void): void {
    const l = this.level;
    this.stack.push({
      node: { name: title, title, type: "number", effect: "setting", crawlSafe: false, sources: [], input: { maxLength: 11, enableKeys, addedInformation: unit } },
      key: `${l?.key ?? ""} > ${title}`,
      entries: [],
      cursor: 0,
      page: 0,
      input: { text: "", fresh: true },
      onTake: make,
    });
  }

  /** The actions on the owner's objects: New, Delete (after Confirm Delete?), Copy System. */
  private act(l: MenuLevel, e: MenuLevel["entries"][number]): "entered" | "chosen" | "nothing" | "info" {
    // New ... from a `Select ...` list, or from an object's own menu (New Site under a site): both add a sibling
    const listKind = l.node.type === "instance-list" && !e.instanceOf ? l.node.instanceOf : undefined;
    const ownKind = l.instance?.kind;
    const kind = e.name.startsWith("New ") ? (listKind ?? ownKind) : undefined;
    if (kind) {
      if (!listKind) this.stack.pop(); // from the object's menu: back to the list it is in
      if (kind === "channel") {
        const trunked = this.resolve().system?.type !== "Conventional";
        this.entry(trunked ? "Input TGID" : "Input Frequency", trunked ? "(HEX)" : "(MHz)", trunked ? "0123456789ABCDEFabcdef" : "0123456789.", (text) => {
          const channels = this.siblings("channel") as ScenarioDepartment["channels"] | undefined;
          if (!channels || !text) return;
          // measured for TGID: 1234 makes a channel named 1234h; the conventional name is a guess
          const name = trunked ? `${text.toUpperCase()}h` : frequencyName(text).trim();
          channels.push(trunked ? { name, tgid: String(parseInt(text, 16)) } : { name, frequency: Number(text).toFixed(4), modulation: "AUTO" });
          this.openNew("channel", name);
        });
        return "entered";
      }
      if (kind === "site-frequency") {
        this.entry("Input Frequency", "(MHz)", "0123456789.", (text) => {
          const site = this.resolve().site;
          if (!site || !text) return;
          site.frequencies.push(Number(text).toFixed(6));
          this.openNew("site-frequency", frequencyName(text));
        });
        return "entered";
      }
      this.create(kind);
      return "entered";
    }
    const instance = l.instance;
    if (/^Delete( |$)/.test(e.name) && instance) {
      const { kind: what, name } = instance;
      this.prompt(["Confirm Delete?", 'Yes="E" / No="."'], () => {
        if (what === "site-frequency") {
          const site = this.resolve().site;
          const at = site?.frequencies.findIndex((f) => frequencyName(f) === name) ?? -1;
          if (site && at >= 0) site.frequencies.splice(at, 1);
        } else {
          const from = this.siblings(what);
          const at = from?.findIndex((x) => x.name === name) ?? -1;
          if (from && at >= 0) from.splice(at, 1);
        }
        // measured: back past the deleted object's menu and its Select ... list, onto the entry that opened it
        this.stack.pop();
        this.stack.pop();
        this.refresh();
      });
      return "info";
    }
    if (e.name === "Copy System" && instance?.kind === "system") {
      const from = this.siblings("system") as ScenarioSystem[] | undefined;
      const original = from?.find((x) => x.name === instance.name);
      if (from && original) from.push({ ...structuredClone(original), name: this.numbered("SYSTEM", from) });
      this.back();
      return "chosen";
    }
    // what the radio itself does (Set All Lists On/Off): it flashes and stays on this level
    if (this.onAction(e.name)) return "chosen";
    return "nothing";
  }

  /** On a Confirm? screen: yes closes it and runs its action; anything else goes back to where it was asked. */
  answerConfirm(yes: boolean): void {
    const l = this.level;
    if (!l?.confirm) return;
    this.stack.pop();
    if (yes) l.confirm.run();
  }

  /** Recomputes the current level's entries (objects added, deleted or renamed), keeping the cursor on its entry. */
  private refresh(): void {
    const l = this.level;
    if (!l || l.confirm) return;
    const was = l.entries[l.cursor]?.name;
    this.stack.pop();
    this.stack.push(l);
    l.entries = this.entriesOf(l.node, l.key);
    const at = l.entries.findIndex((e) => e.name === was);
    l.cursor = at >= 0 ? at : Math.min(l.cursor, Math.max(0, l.entries.length - 1));
  }

  /** A name typed into Rename or Edit Name: the object takes it, and settings kept under its old name follow. */
  private rename(text: string): void {
    const parent = this.stack[this.stack.length - 2];
    const instance = parent?.instance;
    const name = text.trim();
    if (!instance || !name || name === instance.name) return;
    const from = this.siblings(instance.kind);
    const object = from?.find((x) => x.name === instance.name);
    if (!object) return;
    const old = instance.name;
    object.name = name;
    for (const level of this.stack) {
      if (level.instance?.kind === instance.kind && level.instance.name === old) {
        level.instance = { kind: instance.kind, name };
        if (level.node.name === old) level.node = { ...level.node, name };
      }
      level.key = level.key.split(" > ").map((part) => (part === old ? name : part)).join(" > ");
    }
    for (const [key, value] of [...this.settings]) {
      const parts = key.split(" > ");
      if (!parts.includes(old)) continue;
      this.settings.delete(key);
      this.settings.set(parts.map((part) => (part === old ? name : part)).join(" > "), value);
    }
  }

  /** A key in a number entry: digits as EnableKeys allows, `.` deletes, E takes, Menu cancels. */
  inputKey(key: string): "typed" | "taken" | "cancelled" | "nothing" {
    const l = this.level;
    if (!l?.input) return "nothing";
    const input = l.node.input ?? { maxLength: 16, enableKeys: "0123456789" };
    const allowed = input.enableKeys ?? "0123456789";
    if (key.length === 1 && allowed.includes(key)) {
      l.input.text = l.input.fresh ? key : (l.input.text + key).slice(0, input.maxLength);
      l.input.fresh = false;
      return "typed";
    }
    if (key === ".") {
      l.input.text = l.input.text.slice(0, -1);
      l.input.fresh = false;
      return "typed";
    }
    if (key === "E" || key === "^") {
      this.take();
      return "taken";
    }
    if (key === "M") {
      this.back();
      return "cancelled";
    }
    return "nothing";
  }

  /** Takes the typed value: the next prompt of a sequence opens, or the parent returns. */
  private take(): "chosen" {
    const l = this.level;
    if (!l) return "chosen";
    if (l.onTake) {
      this.stack.pop();
      l.onTake(l.input?.text ?? "");
      return "chosen";
    }
    const field = SEARCH_FIELDS[l.node.name];
    const search = field ? this.searchHere() : undefined;
    if (l.input && NAME_ENTRIES.has(l.node.name)) this.rename(l.input.text);
    else if (l.input && field && search) search[field] = l.input.text;
    else if (l.input) this.settings.set(l.key, l.input.text);
    const isInput = (n: MenuNode) => n.type === "number" || n.type === "text";
    const steps = l.sequence?.steps ?? (isInput(l.node) ? [l.node, ...(l.node.children ?? []).filter(isInput)] : [l.node]);
    const at = l.sequence?.at ?? 0;
    const chain = l.sequence?.chain === true;
    if (!chain) this.stack.pop();
    const next = steps[at + 1];
    if (next) this.push(next, { steps, at: at + 1, ...(chain ? { chain } : {}) });
    else if (chain) for (let n = 0; n <= at; n++) this.stack.pop();
    return "chosen";
  }

  /** Text entered through MSV into a number or text entry. */
  setText(text: string): boolean {
    const l = this.level;
    if (!l?.input) return false;
    l.input = { text, fresh: false };
    this.take();
    return true;
  }

  /** Menu: up one level with the cursor on the entry it came from; from the main menu out. */
  back(): boolean {
    this.stack.pop();
    if (this.level?.node.type === "instance-list") this.refresh();
    return this.stack.length > 0;
  }

  /** MSV by index: the item with that Index, hidden or not. */
  chooseIndex(index: number): ReturnType<MenuEngine["enter"]> {
    const l = this.level;
    if (!l) return "nothing";
    const at = l.entries.findIndex((e) => e.index === index);
    if (at < 0) return "nothing";
    l.cursor = at;
    return this.enter();
  }

  /**
   * The MSI page for the current level: the 20 listed entries around the cursor. Reading again without
   * moving returns the same page; moving the cursor past them brings the next (RadioFreq's
   * docs/live/sds100-behavior.md: "Move the cursor with the knob and read again").
   */
  nextPage(): { page: number; pages: number } {
    const l = this.level;
    if (!l) return { page: 0, pages: 1 };
    const listed = this.listed();
    const pages = Math.max(1, Math.ceil(listed.length / 20));
    const current = l.entries[l.cursor];
    const at = current ? listed.indexOf(current) : -1;
    return { page: at >= 0 ? Math.floor(at / 20) : 0, pages };
  }
}
