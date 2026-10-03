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
import type { Scenario } from "./scenario.js";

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
      level.input = { text: this.settings.get(key) ?? node.default ?? "", fresh: true };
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
    // actions that would change or delete something: the emulator does nothing harmful
    return "nothing";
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
    if (l.input) this.settings.set(l.key, l.input.text);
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
