/**
 * The scanner's own database on the card: `HPDB/hpdb.cfg` (FS2 p.18-19) and one `s_nnnnnn.hpd`
 * state file per state, in the `.hpd` grammar with ids filled in (FS2 p.6, p.11-17).
 */
import { stateFileName } from "../card/layout.js";
import { hpdField, hpdFieldIfAny, parseHpdFile, systemName, type HpdFile, type HpdSystem } from "./hpd.js";
import { idValue, parseTabDocument, type TabRecord } from "./tab.js";
import { parseFileTimestamp } from "./timestamp.js";

/* ------------------------------------------------------------------ hpdb.cfg */

export interface HpdbStateInfo {
  stateId: number;
  countryId: number;
  name: string;
  /** two-letter short name; empty for the multi-state entry (StateId=0) */
  shortName: string;
}

export interface HpdbCountyInfo {
  countyId: number;
  stateId: number;
  name: string;
}

/** An `LM` row: the Auto Locate ("Locate Me") table, sorted by LM_SystemID then LM_SiteID (FS2 p.19). */
export interface HpdbLocateRow {
  stateId: number;
  countyId: number;
  trunkId: number;
  siteId: number;
  lmSystemId: string;
  lmSiteId: string;
  lat: number;
  lon: number;
}

/**
 * An `LM_Frequency` row (FS2 p.19). `types` is three characters `xyz`: x Motorola, y P25 Standard,
 * z P25 X2-TDMA; `1` detected, `0` not.
 */
export interface HpdbLocateFrequency {
  frequency: number;
  types: string;
}

export interface HpdbConfig {
  /** `DateModified`: the database version, `MM/DD/YYYY hh:mm:ss` */
  dateModified: string | null;
  states: HpdbStateInfo[];
  counties: HpdbCountyInfo[];
  locate: HpdbLocateRow[];
  locateFrequencies: HpdbLocateFrequency[];
  /** rows of a type this package does not know, kept as read */
  other: TabRecord[];
}

const num = (cell: string | undefined): number => {
  const n = Number(cell ?? "");
  return Number.isFinite(n) ? n : 0;
};

/**
 * Parses hpdb.cfg. FS2 p.19 heads the county record `County`; real files use `CountyInfo`, and both
 * are read. Unknown rows are kept rather than refused, so a database from newer firmware still reads.
 */
export function parseHpdbConfig(text: string): HpdbConfig {
  const cfg: HpdbConfig = { dateModified: null, states: [], counties: [], locate: [], locateFrequencies: [], other: [] };
  for (const rec of parseTabDocument(text).records) {
    const f = rec.fields;
    switch (rec.tag) {
      case "TargetModel":
      case "FormatVersion":
        break;
      case "DateModified":
        cfg.dateModified = f[0] ?? null;
        break;
      case "StateInfo":
        cfg.states.push({ stateId: idValue(f[0]), countryId: idValue(f[1]), name: f[2] ?? "", shortName: f[3] ?? "" });
        break;
      case "CountyInfo":
      case "County":
        cfg.counties.push({ countyId: idValue(f[0]), stateId: idValue(f[1]), name: f[2] ?? "" });
        break;
      case "LM":
        cfg.locate.push({
          stateId: idValue(f[0]),
          countyId: idValue(f[1]),
          trunkId: idValue(f[2]),
          siteId: idValue(f[3]),
          lmSystemId: f[4] ?? "",
          lmSiteId: f[5] ?? "",
          lat: num(f[6]),
          lon: num(f[7]),
        });
        break;
      case "LM_Frequency":
        cfg.locateFrequencies.push({ frequency: num(f[0]), types: f[2] ?? "" });
        break;
      default:
        cfg.other.push(rec);
    }
  }
  return cfg;
}

/** How old the database is in whole days, or null when its date cannot be read. */
export function databaseAgeDays(cfg: Pick<HpdbConfig, "dateModified">, now: Date = new Date()): number | null {
  const d = parseFileTimestamp(cfg.dateModified);
  if (!d) return null;
  return Math.floor((now.getTime() - d.getTime()) / 86_400_000);
}

/* ------------------------------------------------------------------ state files as rows */

export type HpdbSystemKind = "conventional" | "trunked";

export interface HpdbChannelRow {
  id: number;
  departmentId: number;
  systemId: number;
  name: string;
  /** a conventional channel's or a site's frequency in Hz; 0 for a talkgroup */
  frequency: number;
  /** a talkgroup id as written; "" otherwise */
  tgid: string;
  modulation: string;
  /** the audio option as written (FS2 p.54) */
  audioOption: string;
  /** the service type id, 0 when blank */
  serviceType: number;
  kind: "cfreq" | "tgid" | "tfreq";
}

export interface HpdbDepartmentRow {
  id: number;
  systemId: number;
  /** a conventional department (C-Group), a talkgroup group (T-Group) or a site */
  kind: "cgroup" | "tgroup" | "site";
  name: string;
  lat: number;
  lon: number;
  /** miles; 0 when the file gives none */
  range: number;
  channels: HpdbChannelRow[];
}

export interface HpdbSystemRow {
  /** the system's own id (CountyId, AgencyId or TrunkId) */
  id: number;
  stateId: number;
  /** the counties the system serves, from its AreaCounty rows */
  countyIds: number[];
  kind: HpdbSystemKind;
  name: string;
  /** the SystemType as written */
  systemType: string;
  /** sites, then departments, in file order */
  departments: HpdbDepartmentRow[];
}

export interface HpdbStateSummary {
  stateId: number;
  systems: number;
  departments: number;
  channels: number;
}

function channelRow(rec: TabRecord, dept: HpdbDepartmentRow, kind: HpdbChannelRow["kind"]): HpdbChannelRow {
  return {
    id: idValue(rec.fields[0]),
    departmentId: dept.id,
    systemId: dept.systemId,
    name: hpdFieldIfAny(rec, "name"),
    frequency: num(hpdFieldIfAny(rec, "frequency")),
    tgid: hpdFieldIfAny(rec, "tgid"),
    modulation: hpdFieldIfAny(rec, "modulation"),
    audioOption: hpdFieldIfAny(rec, "audioOption"),
    serviceType: num(hpdFieldIfAny(rec, "serviceType")),
    kind,
  };
}

function departmentRow(rec: TabRecord, systemId: number, kind: HpdbDepartmentRow["kind"]): HpdbDepartmentRow {
  return {
    id: idValue(rec.fields[0]),
    systemId,
    kind,
    name: hpdField(rec, "name"),
    lat: num(hpdField(rec, "lat")),
    lon: num(hpdField(rec, "lon")),
    range: num(hpdField(rec, "range")),
    channels: [],
  };
}

function systemRow(sys: HpdSystem, stateId: number): HpdbSystemRow {
  const id = idValue(sys.rec.fields[0]);
  const departments: HpdbDepartmentRow[] = [];
  for (const site of sys.sites) {
    const d = departmentRow(site.rec, id, "site");
    d.channels = site.freqs.map((r) => channelRow(r, d, "tfreq"));
    departments.push(d);
  }
  for (const g of sys.groups) {
    const d = departmentRow(g.rec, id, g.rec.tag === "T-Group" ? "tgroup" : "cgroup");
    d.channels = g.channels.map((r) => channelRow(r, d, d.kind === "cgroup" ? "cfreq" : "tgid"));
    departments.push(d);
  }
  const countyIds = sys.attributes.filter((r) => r.tag === "AreaCounty").map((r) => idValue(r.fields[1]));
  return {
    id,
    // a system's ParentId is its state; fall back to the state the file is named for
    stateId: idValue(sys.rec.fields[1]) || stateId,
    countyIds: [...new Set(countyIds.filter((n) => n > 0))],
    kind: sys.rec.tag === "Trunk" ? "trunked" : "conventional",
    name: systemName(sys),
    systemType: hpdField(sys.rec, "systemType"),
    departments,
  };
}

/** One parsed state file as rows. */
export function indexHpdFile(file: HpdFile, stateId: number): HpdbSystemRow[] {
  return file.systems.map((s) => systemRow(s, stateId));
}

/** One state file's text as rows. State files can be several megabytes; index them one at a time. */
export function indexStateFile(text: string, stateId: number): HpdbSystemRow[] {
  return indexHpdFile(parseHpdFile(text), stateId);
}

export function summarizeState(stateId: number, systems: readonly HpdbSystemRow[]): HpdbStateSummary {
  let departments = 0;
  let channels = 0;
  for (const s of systems) {
    departments += s.departments.length;
    for (const d of s.departments) channels += d.channels.length;
  }
  return { stateId, systems: systems.length, departments, channels };
}

/* ------------------------------------------------------------------ reading a whole database */

/** Reads a file of the HPDB folder by name; undefined when it is not there. */
export type HpdbFileReader = (name: string) => Promise<string | undefined> | string | undefined;

export interface HpdbIndexProgress {
  /** state files finished */
  done: number;
  total: number;
  /** the state just finished */
  state: string;
  systems: number;
}

export interface HpdbIndexOptions {
  /** only these states (default: every state hpdb.cfg lists) */
  stateIds?: readonly number[];
  onProgress?: (p: HpdbIndexProgress) => void;
  /** stop early; what was read so far is returned */
  signal?: { readonly aborted: boolean };
}

export interface HpdbIndex {
  config: HpdbConfig;
  systems: HpdbSystemRow[];
  summaries: HpdbStateSummary[];
}

export class HpdbError extends Error {
  override name = "HpdbError";
}

/**
 * Reads hpdb.cfg, then each state file it lists. A missing state file is skipped rather than fatal
 * (an interrupted copy is still worth reading); the summaries say which states were read.
 */
export async function indexHpdb(read: HpdbFileReader, opts: HpdbIndexOptions = {}): Promise<HpdbIndex> {
  const cfgText = await read("hpdb.cfg");
  if (cfgText === undefined) throw new HpdbError("No hpdb.cfg in the HPDB folder: this card has no scanner database.");
  const config = parseHpdbConfig(cfgText);
  if (config.states.length === 0) throw new HpdbError("hpdb.cfg lists no states.");
  const wanted = opts.stateIds ? config.states.filter((s) => opts.stateIds?.includes(s.stateId)) : config.states;
  const systems: HpdbSystemRow[] = [];
  const summaries: HpdbStateSummary[] = [];
  let done = 0;
  for (const state of wanted) {
    if (opts.signal?.aborted) break;
    const text = await read(stateFileName(state.stateId));
    if (text !== undefined) {
      const rows = indexStateFile(text, state.stateId);
      systems.push(...rows);
      summaries.push(summarizeState(state.stateId, rows));
    }
    done += 1;
    opts.onProgress?.({ done, total: wanted.length, state: state.name, systems: systems.length });
  }
  return { config, systems, summaries };
}
