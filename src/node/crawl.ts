/**
 * The read-only menu crawler: walks a radio's menus through MNU, MSI, MSV and MSB, captures every
 * reply verbatim, and compares each level with the menu tree in the data package. It never
 * chooses a value, never flips a row, never enters an entry the tree does not mark safe, and
 * it reads the radio's settings before and after to prove nothing changed.
 *
 * Dry-run it against the emulator first (`uniden-api crawl --emulator`), then on a radio with
 * the port free.
 */
import type { MenuNode, MenuTree } from "../data/types.js";
import { CommandRefused, CommandTimeout } from "../core/errors.js";
import type { Scanner } from "../core/scanner.js";
import type { XmlNode } from "../core/xml.js";
import { decodeLatin1 } from "../core/framing.js";

export interface CrawlLevel {
  path: string[];
  title: string;
  menuType: string;
  value: string;
  selected: string;
  entries: { name: string; index: string; value?: string }[];
  input?: Record<string, string>;
  /** Verbatim replies, Latin-1 text. */
  msi: string[];
  sts: string;
  gsi: string;
  /** How this level compares with the data tree. */
  diff: string[];
  skipped: { name: string; why: string }[];
}

export interface CrawlReport {
  identity: { model: string; firmware: string };
  started: string;
  finished: string;
  baseline: Record<string, string>;
  after: Record<string, string>;
  unchanged: boolean;
  levels: CrawlLevel[];
  problems: string[];
  /** Entries the radio showed that the tree does not have, by path. */
  unknownEntries: { path: string[]; name: string; index: string }[];
}

export interface CrawlOptions {
  tree: MenuTree;
  /** Milliseconds for the whole crawl; default 15 minutes. */
  deadlineMs?: number;
  maxDepth?: number;
  /** Enter at most this many instances of an owner-object level (favorites lists, systems...). */
  instancesPerLevel?: number;
  log?: (line: string) => void;
}

const SAFE_TYPES = new Set(["menu", "instance-list", "value-list", "number", "text", "onoff-list", "location"]);

function findChild(node: MenuNode, name: string): MenuNode | undefined {
  const direct = node.children?.find((c) => c.name === name || c.title === name);
  if (direct) return direct;
  if (node.type === "instance-list") return node.children?.find((c) => c.name === "{instance}");
  return undefined;
}

function expectedNames(node: MenuNode): string[] {
  if (node.type === "value-list") return node.values ?? [];
  // An input's children are the prompts that follow it (Set Year, then Set Month, then Set Day); nothing lists them.
  if (node.type === "number" || node.type === "text") return [];
  return (node.children ?? []).filter((c) => !c.hiddenFromMsi && c.name !== "{instance}").map((c) => c.name);
}

export async function crawlMenus(scanner: Scanner, options: CrawlOptions): Promise<CrawlReport> {
  const log = options.log ?? (() => undefined);
  const deadline = Date.now() + (options.deadlineMs ?? 15 * 60_000);
  const maxDepth = options.maxDepth ?? 8;
  const perLevel = options.instancesPerLevel ?? 1;
  const problems: string[] = [];
  const unknownEntries: CrawlReport["unknownEntries"] = [];
  const levels: CrawlLevel[] = [];
  const started = new Date().toISOString();

  const readBaseline = async (): Promise<Record<string, string>> => {
    const out: Record<string, string> = {};
    for (const name of ["VOL", "SQL", "FQK", "SVC"]) {
      try {
        out[name] = decodeLatin1((await scanner.command(name)).raw).trim();
      } catch (e) {
        out[name] = `error: ${e instanceof Error ? e.message : String(e)}`;
      }
    }
    return out;
  };

  const identity = await scanner.identity();
  log(`radio: ${identity.model} ${identity.firmware}`);
  const state = await scanner.state();
  if (!state.scanning) throw new Error(`the radio must be scanning to start (it reports ${state.state}); resume it first`);
  const baseline = await readBaseline();

  const raw = async (name: string, params: (string | number)[] = []): Promise<string> => decodeLatin1((await scanner.command(name, params)).raw);

  /**
   * MSI until it describes the level we expect: right after a key the radio can still describe the
   * previous level. `until` says what counts as arrived: a title we are returning to, or any title
   * other than the one we just left.
   */
  const readLevel = async (until: { is: string } | { not: string } | null): Promise<{ xml: XmlNode | null; pages: string[] }> => {
    let last: { xml: XmlNode | null; pages: string[] } = { xml: null, pages: [] };
    for (let attempt = 0; attempt < 8; attempt++) {
      const pages: string[] = [];
      const xml = await scanner.transaction(async () => {
        const first = await scanner.connection.send("MSI");
        if (!first) return null;
        pages.push(decodeLatin1(first.raw));
        return first.xml ?? null;
      });
      last = { xml, pages };
      const name = xml?.attributes.Name?.trim() ?? "";
      if (until === null || xml?.attributes.MenuType !== "TypeSelect") return last;
      if ("is" in until ? name === until.is : name !== until.not) return last;
      await new Promise((r) => setTimeout(r, 300));
    }
    return last;
  };

  const walk = async (node: MenuNode, path: string[], depth: number, expectedTitle?: string): Promise<void> => {
    if (Date.now() > deadline) {
      problems.push(`deadline reached at ${path.join(" > ")}`);
      return;
    }
    const full = await scanner.menu();
    if (!full) {
      problems.push(`no MSI at ${path.join(" > ")}`);
      return;
    }
    const title = full.attributes.Name?.trim() ?? "";
    const menuType = full.attributes.MenuType ?? "";
    const items = full.children.filter((c) => c.tag === "MenuItem").map((c) => {
      const entry: { name: string; index: string; value?: string } = { name: c.attributes.Name ?? "", index: c.attributes.Index ?? "" };
      if (c.attributes.Value !== undefined) entry.value = c.attributes.Value;
      return entry;
    });
    const level: CrawlLevel = {
      path,
      title,
      menuType,
      value: full.attributes.Value ?? "",
      selected: full.attributes.Selected ?? "",
      entries: items,
      msi: [await raw("MSI")],
      sts: await raw("STS"),
      gsi: await raw("GSI"),
      diff: [],
      skipped: [],
    };
    const input = full.children.find((c) => c.tag === "MenuInput" || c.tag === "MenuLocation");
    if (input) level.input = { ...input.attributes };
    levels.push(level);
    log(`${"  ".repeat(depth)}${title} (${menuType}, ${items.length} items)`);

    // Compare with the tree.
    const expected = expectedNames(node);
    const seen = items.map((i) => i.name);
    for (const n of expected) if (!seen.includes(n) && node.type !== "instance-list") level.diff.push(`tree has "${n}", radio did not list it`);
    for (const i of items) {
      if (node.type === "instance-list") continue;
      if (!expected.includes(i.name)) {
        level.diff.push(`radio listed "${i.name}" (index ${i.index}), not in the tree`);
        unknownEntries.push({ path, name: i.name, index: i.index });
      }
    }
    const treeTitle = expectedTitle ?? node.title ?? node.name;
    if (treeTitle !== title && node.name !== title) level.diff.push(`title: tree says "${treeTitle}", radio says "${title}"`);
    const treeType = node.type === "number" || node.type === "text" ? "TypeInput" : node.type === "location" ? "TypeLocation" : "TypeSelect";
    if (menuType !== treeType) level.diff.push(`type: tree says ${node.type} (${treeType}), radio says ${menuType}`);

    if (depth >= maxDepth || menuType !== "TypeSelect" || node.type === "value-list") return;

    // Descend into safe entries only.
    let instancesEntered = 0;
    for (const item of items) {
      if (Date.now() > deadline) break;
      const child = node.type === "instance-list" && !node.children?.some((c) => c.name === item.name) ? findChild(node, "{instance}") : findChild(node, item.name);
      if (!child) {
        level.skipped.push({ name: item.name, why: "not in the tree" });
        continue;
      }
      if (!child.crawlSafe || !SAFE_TYPES.has(child.type)) {
        level.skipped.push({ name: item.name, why: `${child.type}${child.crawlSafe ? "" : ", not crawl-safe"}` });
        continue;
      }
      if (item.value !== undefined) {
        level.skipped.push({ name: item.name, why: "an On/Off row; selecting it would flip it" });
        continue;
      }
      if (child.name === "{instance}") {
        if (instancesEntered >= perLevel) continue;
        instancesEntered++;
      }
      try {
        await scanner.setMenuValue(item.index);
        const { xml } = await readLevel({ not: title });
        if (!xml) {
          problems.push(`entering "${item.name}" at ${path.join(" > ")}: no menu came back`);
          await scanner.menuBack();
          continue;
        }
        if (xml.attributes.MenuType === "TypeError") {
          level.skipped.push({ name: item.name, why: "opened a screen MSI cannot describe (TypeError); pressed . then backed out" });
          await scanner.press(".");
          await readLevel({ is: title });
          continue;
        }
        if ((xml.attributes.Name?.trim() ?? "") === title && xml.attributes.MenuType === "TypeSelect") {
          level.skipped.push({ name: item.name, why: "selecting it did not open a level (the radio stayed here)" });
          continue;
        }
        // An owner's object (a favorites list, a system...) is titled by its own name.
        await walk(child, [...path, item.name], depth + 1, child.name === "{instance}" ? item.name : undefined);
        await scanner.menuBack();
        const back = await readLevel({ is: title });
        if ((back.xml?.attributes.Name?.trim() ?? "") !== title) {
          problems.push(`after "${item.name}" at ${path.join(" > ")}: expected to be back at "${title}", MSI says "${back.xml?.attributes.Name ?? "?"}"`);
          return;
        }
      } catch (e) {
        if (e instanceof CommandTimeout) {
          problems.push(`timeout entering "${item.name}" at ${path.join(" > ")}: ${e.message}`);
          return;
        }
        if (e instanceof CommandRefused) {
          level.skipped.push({ name: item.name, why: `refused: ${e.message}` });
          continue;
        }
        throw e;
      }
    }
  };

  await scanner.openMenu("TOP");
  await readLevel({ is: options.tree.root.title ?? options.tree.root.name });
  try {
    await walk(options.tree.root, [], 0);
  } finally {
    try {
      await scanner.menuBack({ exitMenu: true });
    } catch {
      /* report below */
    }
  }
  const resumed = await scanner.confirm((s) => s.scanning, { timeout: 5000 });
  if (!resumed.confirmed) problems.push(`the radio did not report scanning after the crawl (state ${resumed.observed.state})`);
  const after = await readBaseline();
  const unchanged = JSON.stringify(after) === JSON.stringify(baseline);
  if (!unchanged) problems.push("a setting changed during the crawl: " + JSON.stringify({ baseline, after }));
  return { identity, started, finished: new Date().toISOString(), baseline, after, unchanged, levels, problems, unknownEntries };
}
