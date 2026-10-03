/**
 * A `.hpd` file as a tree: systems, their sites and departments, and their channels (FS2 p.11-17).
 * Every node keeps its records as read, and the rows that describe a node (rectangles, band plans,
 * fleet maps, unit ids, ...) stay in file order, so an unchanged file is written back byte for byte.
 */
import { headerRecords, splitHeader } from "../card/header.js";
import { CARD_EOL } from "../card/text.js";
import { activeColumns, getField, newRecord, setField, type LayoutOptions } from "./columns.js";
import type { SystemType } from "./enums.js";
import { HPD_SCHEMAS, hpdSchemaFor } from "./hpd-schema.js";
import { cloneRecord, parseTabDocument, serializeTabDocument, type TabDocument, type TabRecord } from "./tab.js";

/** A trunked site: its `Site` record, the rows that describe it, and its frequencies. */
export interface HpdSite {
  rec: TabRecord;
  /** Rectangle, BandPlan_Mot, BandPlan_P25 and any unknown rows before the first frequency, in file order. */
  attributes: TabRecord[];
  freqs: TabRecord[];
  /** rows after the frequencies this package does not place */
  extra: TabRecord[];
}

/** A department: a `C-Group` or `T-Group`, the rows that describe it, and its channels. */
export interface HpdGroup {
  rec: TabRecord;
  /** Rectangle rows and any unknown rows before the first channel, in file order. */
  attributes: TabRecord[];
  channels: TabRecord[];
  extra: TabRecord[];
}

/** A `Conventional` or `Trunk` system. */
export interface HpdSystem {
  rec: TabRecord;
  /**
   * AreaState, AreaCounty, FleetMap, UnitIds, AvoidTgids, DQKs_Status and any unknown rows before the
   * first site or department, in file order.
   */
  attributes: TabRecord[];
  sites: HpdSite[];
  groups: HpdGroup[];
}

export interface HpdFile {
  header: TabRecord[];
  /** rows before the first system */
  leading: TabRecord[];
  systems: HpdSystem[];
  eol: TabDocument["eol"];
  trailingNewline: boolean;
}

export const emptySystem = (rec: TabRecord): HpdSystem => ({ rec, attributes: [], sites: [], groups: [] });
export const emptySite = (rec: TabRecord): HpdSite => ({ rec, attributes: [], freqs: [], extra: [] });
export const emptyGroup = (rec: TabRecord): HpdGroup => ({ rec, attributes: [], channels: [], extra: [] });

const SYSTEM_ATTRIBUTE_TAGS = new Set(["AreaState", "AreaCounty", "FleetMap", "UnitIds", "AvoidTgids", "DQKs_Status"]);

export function parseHpdFile(text: string): HpdFile {
  return hpdFromDocument(parseTabDocument(text));
}

/**
 * Builds the tree. A row goes to the node it follows: system attribute rows before the first
 * department belong to the system; rectangles and band plans before the first channel belong to the
 * department. A row this package cannot place stays under the node it follows, in order.
 */
export function hpdFromDocument(doc: TabDocument): HpdFile {
  const { header, body } = splitHeader(doc);
  const file: HpdFile = { header, leading: [], systems: [], eol: doc.eol, trailingNewline: doc.trailingNewline };
  let sys: HpdSystem | undefined;
  let site: HpdSite | undefined;
  let group: HpdGroup | undefined;

  /** Where a row goes when it is not a child of the current department. */
  const place = (rec: TabRecord): void => {
    const dept = site ?? group;
    if (dept) {
      const started = site ? site.freqs.length > 0 : (group?.channels.length ?? 0) > 0;
      (started ? dept.extra : dept.attributes).push(rec);
    } else if (sys) sys.attributes.push(rec);
    else file.leading.push(rec);
  };

  for (const rec of body) {
    switch (rec.tag) {
      case "Conventional":
      case "Trunk":
        sys = emptySystem(rec);
        file.systems.push(sys);
        site = group = undefined;
        break;
      case "Site":
        if (!sys) {
          file.leading.push(rec);
          break;
        }
        site = emptySite(rec);
        group = undefined;
        sys.sites.push(site);
        break;
      case "C-Group":
      case "T-Group":
        if (!sys) {
          file.leading.push(rec);
          break;
        }
        group = emptyGroup(rec);
        site = undefined;
        sys.groups.push(group);
        break;
      case "T-Freq":
        if (site) site.freqs.push(rec);
        else place(rec);
        break;
      case "C-Freq":
      case "TGID":
        if (group) group.channels.push(rec);
        else place(rec);
        break;
      default:
        // AreaState, AreaCounty, FleetMap, UnitIds, AvoidTgids, DQKs_Status, Rectangle, the band
        // plans, and rows this package does not know
        place(rec);
    }
  }
  return file;
}

export function hpdToDocument(file: HpdFile): TabDocument {
  const records: TabRecord[] = [...file.header, ...file.leading];
  for (const sys of file.systems) {
    records.push(sys.rec, ...sys.attributes);
    for (const site of sys.sites) records.push(site.rec, ...site.attributes, ...site.freqs, ...site.extra);
    for (const g of sys.groups) records.push(g.rec, ...g.attributes, ...g.channels, ...g.extra);
  }
  return { records, eol: file.eol, trailingNewline: file.trailingNewline };
}

export function serializeHpdFile(file: HpdFile): string {
  return serializeTabDocument(hpdToDocument(file));
}

export function newHpdFile(): HpdFile {
  return { header: headerRecords(), leading: [], systems: [], eol: CARD_EOL, trailingNewline: true };
}

/* ------------------------------------------------------------------ attribute rows */

// UNVERIFIED: re-derive from FS2 p.11-15
// The specification lists the records but not their order under a system or site. This order is
// used only when this package adds a row; rows read from a file keep their place.
const SYSTEM_ATTRIBUTE_ORDER = ["AreaState", "AreaCounty", "FleetMap", "UnitIds", "AvoidTgids", "DQKs_Status"];
// UNVERIFIED: re-derive from FS2 p.14-15
const DEPARTMENT_ATTRIBUTE_ORDER = ["Rectangle", "BandPlan_Mot", "BandPlan_P25"];

/** The attribute rows of a node with the given tag. */
export function attributesOf(node: { attributes: TabRecord[] }, tag: string): TabRecord[] {
  return node.attributes.filter((r) => r.tag === tag);
}

/** The first attribute row with the given tag, if any. */
export function attributeOf(node: { attributes: TabRecord[] }, tag: string): TabRecord | undefined {
  return node.attributes.find((r) => r.tag === tag);
}

/**
 * Replaces the first attribute row with the record's tag, or inserts the record after the rows that
 * come before it in the canonical order.
 */
export function setAttribute(node: { attributes: TabRecord[] }, rec: TabRecord): void {
  const at = node.attributes.findIndex((r) => r.tag === rec.tag);
  if (at >= 0) {
    node.attributes[at] = rec;
    return;
  }
  addAttribute(node, rec);
}

/** Adds an attribute row (several are allowed: UnitIds, AvoidTgids, Rectangle) at its canonical place. */
export function addAttribute(node: { attributes: TabRecord[] }, rec: TabRecord): void {
  const order = SYSTEM_ATTRIBUTE_TAGS.has(rec.tag) ? SYSTEM_ATTRIBUTE_ORDER : DEPARTMENT_ATTRIBUTE_ORDER;
  const rank = (tag: string): number => {
    const i = order.indexOf(tag);
    return i < 0 ? order.length : i;
  };
  const r = rank(rec.tag);
  let at = node.attributes.length;
  for (let i = node.attributes.length - 1; i >= 0; i--) {
    if (rank(node.attributes[i]?.tag ?? "") <= r) {
      at = i + 1;
      break;
    }
    at = i;
  }
  node.attributes.splice(at, 0, rec);
}

export function removeAttributes(node: { attributes: TabRecord[] }, tag: string): void {
  node.attributes = node.attributes.filter((r) => r.tag !== tag);
}

/* ------------------------------------------------------------------ typed access */

/** Reads a field of an `.hpd` record by column key. */
export function hpdField(rec: TabRecord, key: string, opts?: LayoutOptions): string {
  const schema = hpdSchemaFor(rec.tag);
  if (!schema) throw new Error(`No schema for tag ${rec.tag}`);
  return getField(rec, schema, key, opts);
}

/** Like {@link hpdField}, but "" for a column the record type does not have. */
export function hpdFieldIfAny(rec: TabRecord, key: string, opts?: LayoutOptions): string {
  const schema = hpdSchemaFor(rec.tag);
  if (!schema || !activeColumns(schema, opts).some((c) => c.key === key)) return "";
  return getField(rec, schema, key, opts);
}

export function setHpdField(rec: TabRecord, key: string, value: string, opts?: LayoutOptions): void {
  const schema = hpdSchemaFor(rec.tag);
  if (!schema) throw new Error(`No schema for tag ${rec.tag}`);
  setField(rec, schema, key, value, opts);
}

/** A new record for a tag, with the schema's defaults and the given values. */
export function makeHpdRecord(tag: string, values: Readonly<Record<string, string>> = {}, opts?: LayoutOptions): TabRecord {
  const schema = HPD_SCHEMAS[tag];
  if (!schema) throw new Error(`No schema for tag ${tag}`);
  return newRecord(schema, values, opts);
}

export const systemName = (s: HpdSystem): string => hpdField(s.rec, "name");
export const systemType = (s: HpdSystem): SystemType => hpdField(s.rec, "systemType") as SystemType;
export const isTrunkSystem = (s: HpdSystem): boolean => s.rec.tag === "Trunk";

/** Deep copy of a system. */
export function cloneSystem(s: HpdSystem): HpdSystem {
  return {
    rec: cloneRecord(s.rec),
    attributes: s.attributes.map(cloneRecord),
    sites: s.sites.map((site) => ({
      rec: cloneRecord(site.rec),
      attributes: site.attributes.map(cloneRecord),
      freqs: site.freqs.map(cloneRecord),
      extra: site.extra.map(cloneRecord),
    })),
    groups: s.groups.map((g) => ({
      rec: cloneRecord(g.rec),
      attributes: g.attributes.map(cloneRecord),
      channels: g.channels.map(cloneRecord),
      extra: g.extra.map(cloneRecord),
    })),
  };
}

/* ------------------------------------------------------------------ database to favorites */

/**
 * Rewrites one record into the favorites form: ids empty (FS2 p.6: a favorites list does not need
 * MyId or ParentId), reserves at their fixed value, empty per-user columns given their defaults.
 * Records with a variable tail keep their tail; only their id is cleared.
 */
export function toFavoritesRecord(rec: TabRecord, opts: LayoutOptions = {}): void {
  const schema = hpdSchemaFor(rec.tag);
  if (!schema) return;
  const cols = activeColumns(schema, opts);
  const out: string[] = cols.map((c, i) => {
    const v = rec.fields[i] ?? "";
    if (c.kind === "id") return "";
    if (c.kind === "reserve") return c.default ?? "";
    return v === "" && c.default !== undefined ? c.default : v;
  });
  if (schema.variableTail) out.push(...rec.fields.slice(cols.length));
  rec.fields = out;
}

/**
 * A database system (ids present, per-user columns blank) as a favorites-list system: ids cleared,
 * defaults filled in, the area rows dropped (FS2 p.12: a favorites list does not need them) and a
 * department quick-key row added when the system has none.
 */
export function toFavoritesSystem(src: HpdSystem, opts: LayoutOptions = {}): HpdSystem {
  const s = cloneSystem(src);
  toFavoritesRecord(s.rec, opts);
  s.attributes = s.attributes.filter((r) => r.tag !== "AreaState" && r.tag !== "AreaCounty");
  s.attributes.forEach((r) => {
    toFavoritesRecord(r, opts);
  });
  if (!attributeOf(s, "DQKs_Status")) addAttribute(s, makeHpdRecord("DQKs_Status", {}, opts));
  for (const site of s.sites) {
    toFavoritesRecord(site.rec, opts);
    site.attributes.forEach((r) => {
      toFavoritesRecord(r, opts);
    });
    site.freqs.forEach((r) => {
      toFavoritesRecord(r, opts);
    });
  }
  for (const g of s.groups) {
    toFavoritesRecord(g.rec, opts);
    g.attributes.forEach((r) => {
      toFavoritesRecord(r, opts);
    });
    g.channels.forEach((r) => {
      toFavoritesRecord(r, opts);
    });
  }
  return s;
}

/** Every channel (C-Freq or TGID) in file order, with its system and department. */
export function* walkChannels(file: HpdFile): Generator<{ system: HpdSystem; group: HpdGroup; channel: TabRecord }> {
  for (const system of file.systems) for (const group of system.groups) for (const channel of group.channels) yield { system, group, channel };
}

export function countChannels(file: HpdFile): number {
  let n = 0;
  for (const s of file.systems) for (const g of s.groups) n += g.channels.length;
  return n;
}
