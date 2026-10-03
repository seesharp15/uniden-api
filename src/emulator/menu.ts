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
import type { Scenario, ScenarioDepartment, ScenarioList, ScenarioSite, ScenarioSystem } from "./scenario.js";

export interface MenuLevel {
  node: MenuNode;
  /** Where this level's setting lives: the ancestors' names and its own, joined. */
  key: string;
  /** The entries as shown, in order, with the tree node behind each (an instance has a synthetic node). */
  entries: { name: string; node: MenuNode; value?: string | undefined; hidden: boolean; index: number; instanceOf?: string | undefined }[];
  cursor: number;
  /** Unused: MSI lists the 20 entries around the cursor (see `nextPage`). Kept for snapshots. */
  page: number;
  /** The owner's object this level is about (a favorites list, a system, ...), when entered through one. */
  instance?: { kind: string; name: string } | undefined;
  /** A "Confirm Delete?" screen: E or the knob push runs it, any other key goes back. */
  confirm?: { name: string; run: () => void } | undefined;
  /** For number entry. */
  input?: { text: string; fresh: boolean } | undefined;
  /** A prompt that is one step of a sequence (Set Date asks the year, then the month, then the day). */
  sequence?: { steps: MenuNode[]; at: number } | undefined;
}

export interface MenuEngineOptions {
  tree: MenuTree;
  scenario: Scenario;
  /** The current value of a setting by its node path, for value lists and On/Off rows. */
  settings: Map<string, string>;
  /** The On/Off value of an owner-object row (a favorites list in Select Lists to Monitor), from the radio's state. */
  instanceValue?: (kind: string, name: string) => string | undefined;
}

const INFO_TYPES = new Set(["info", "prompt"]);
/** The text entries that name the object they sit under. */
const NAME_ENTRIES = new Set(["Rename", "Edit Name"]);

export class MenuEngine {
  readonly tree: MenuTree;
  readonly scenario: Scenario;
  readonly settings: Map<string, string>;
  private readonly instanceValue: (kind: string, name: string) => string | undefined;
  private stack: MenuLevel[] = [];

  constructor(options: MenuEngineOptions) {
    this.tree = options.tree;
    this.scenario = options.scenario;
    this.settings = options.settings;
    this.instanceValue = options.instanceValue ?? (() => undefined);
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
      const current = this.settings.get(key) ?? node.default;
      const at = level.entries.findIndex((e) => e.name === current);
      level.cursor = at >= 0 ? at : 0;
    }
    if (node.type === "number" || node.type === "text") {
      const naming = NAME_ENTRIES.has(node.name) ? this.level?.instance?.name : undefined;
      level.input = { text: naming ?? this.settings.get(key) ?? node.default ?? "", fresh: true };
    }
    this.stack.push(level);
  }

  private entriesOf(node: MenuNode, key: string): MenuLevel["entries"] {
    const entries: MenuLevel["entries"] = [];
    let index = 0;
    const add = (name: string, child: MenuNode, value?: string, instanceOf?: string) => {
      entries.push({ name, node: child, value, hidden: child.hiddenFromMsi === true, index: index++, instanceOf });
    };
    const rowValue = (name: string, child: MenuNode, kind?: string) => this.settings.get(`${key} > ${name}`) ?? (kind ? this.instanceValue(kind, name) : undefined) ?? child.default ?? "Off";
    if (node.type === "value-list") {
      for (const v of node.values ?? []) add(v, { name: v, type: "action", effect: "setting", crawlSafe: false, sources: [] });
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
    for (const c of node.children ?? []) {
      if (c.type === "onoff-row") add(c.name, c, rowValue(c.name, c));
      else add(c.name, c);
    }
    return entries;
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
    if (l.node.type === "value-list") {
      if (l.node.name === "New System") {
        this.back();
        this.create("system", e.name);
        return "entered";
      }
      this.settings.set(l.key, e.name);
      this.back();
      return "chosen";
    }
    if (l.node.type === "number" || l.node.type === "text") return this.take();
    if (e.node.type === "onoff-row") {
      if (/^-+$/.test(e.value ?? "")) return "nothing";
      const next = e.value === "On" ? "Off" : "On";
      e.value = next;
      this.settings.set(`${l.key} > ${e.name}`, next);
      return "flipped";
    }
    if (e.node.type === "menu" || e.node.type === "value-list" || e.node.type === "number" || e.node.type === "text" || e.node.type === "instance-list" || e.node.type === "onoff-list" || e.node.type === "location") {
      this.push(e.node, undefined, e.instanceOf ? { kind: e.instanceOf, name: e.name } : undefined);
      return "entered";
    }
    if (INFO_TYPES.has(e.node.type)) {
      this.push(e.node);
      return "info";
    }
    if (e.node.type === "action") return this.act(l, e);
    // other actions that would change something: the emulator does nothing harmful
    return "nothing";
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
      default:
        return undefined;
    }
  }

  private freeName(base: string, taken: { name: string }[]): string {
    if (!taken.some((x) => x.name === base)) return base;
    for (let n = 2; ; n++) if (!taken.some((x) => x.name === `${base} ${n}`)) return `${base} ${n}`;
  }

  /**
   * A new object in the level it was asked for, as "New Favorites List" does on the radio: it is added
   * and its editor opens. `type` is the system type New System asked for.
   */
  private create(kind: string, type?: string): void {
    const into = this.siblings(kind);
    const l = this.level;
    if (!into || !l) return;
    const base = { "favorites-list": "New Favorites List", system: "New System", site: "New Site", department: "New Department", channel: "New Channel" }[kind] ?? "New";
    const name = this.freeName(base, into);
    const conventional = type === "Conventional" || this.resolve().system?.type === "Conventional";
    const made =
      kind === "favorites-list"
        ? { name, monitor: false, systems: [] }
        : kind === "system"
          ? { name, type: type ?? "Conventional", departments: [], ...(type === "Conventional" ? {} : { sites: [] }) }
          : kind === "site"
            ? { name, frequencies: [] }
            : kind === "department"
              ? { name, channels: [] }
              : { name, ...(conventional ? { frequency: "0.0000", modulation: "AUTO" } : { tgid: "0" }) };
    (into as object[]).push(made);
    this.refresh();
    const top = l;
    const at = top.entries.findIndex((e) => e.instanceOf === kind && e.name === name);
    if (at < 0) return;
    top.cursor = at;
    const entry = top.entries[at];
    if (entry && entry.node.type !== "onoff-row") this.push(entry.node, undefined, { kind, name });
  }

  /** The actions on the owner's objects: New, Delete (after Confirm Delete?), Copy System. */
  private act(l: MenuLevel, e: MenuLevel["entries"][number]): "entered" | "chosen" | "nothing" | "info" {
    if (l.node.type === "instance-list" && e.name.startsWith("New ") && !e.instanceOf && l.node.instanceOf) {
      this.create(l.node.instanceOf);
      return "entered";
    }
    const instance = l.instance;
    if (/^Delete( |$)/.test(e.name) && instance && this.siblings(instance.kind)) {
      const kind = instance.kind;
      const name = instance.name;
      this.stack.push({
        node: { name: "Confirm Delete?", type: "prompt", effect: "destructive", crawlSafe: false, sources: [] },
        key: `${l.key} > ${e.name}`,
        entries: [],
        cursor: 0,
        page: 0,
        confirm: {
          name,
          run: () => {
            const from = this.siblings(kind);
            const at = from?.findIndex((x) => x.name === name) ?? -1;
            if (from && at >= 0) from.splice(at, 1);
          },
        },
      });
      return "info";
    }
    if (e.name === "Copy System" && instance?.kind === "system") {
      const from = this.siblings("system") as ScenarioSystem[] | undefined;
      const original = from?.find((x) => x.name === instance.name);
      if (from && original) from.push({ ...structuredClone(original), name: this.freeName(`${original.name} Copy`, from) });
      this.back();
      return "chosen";
    }
    return "nothing";
  }

  /** On a Confirm Delete? screen: yes deletes and returns to the list the object was in; anything else goes back. */
  answerConfirm(yes: boolean): void {
    const l = this.level;
    if (!l?.confirm) return;
    if (!yes) {
      this.back();
      return;
    }
    l.confirm.run();
    this.stack.pop(); // the confirm screen
    this.stack.pop(); // the deleted object's own level
    this.refresh();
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
    if (l.input && NAME_ENTRIES.has(l.node.name)) this.rename(l.input.text);
    else if (l.input) this.settings.set(l.key, l.input.text);
    const isInput = (n: MenuNode) => n.type === "number" || n.type === "text";
    const steps = l.sequence?.steps ?? (isInput(l.node) ? [l.node, ...(l.node.children ?? []).filter(isInput)] : [l.node]);
    const at = l.sequence?.at ?? 0;
    this.stack.pop();
    const next = steps[at + 1];
    if (next) this.push(next, { steps, at: at + 1 });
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
