/**
 * What the radio is doing, folded from one snapshot by rules that live in the data package, so
 * every implementation agrees. The radio stops reporting elements it has not changed (a menu
 * or an analysis screen names no list, system, department or site), so names are carried from
 * earlier readings and listed in `stale`. A name is never carried over an element the radio IS
 * reporting, even one reported without a Name: it may be a different object reported by Index
 * alone (the unnamed-department sentinel is Index 4294967295).
 */
import type { Snapshot } from "./snapshot.js";
import { xmlChild, type XmlNode } from "./xml.js";

export interface ScanRule {
  state: string;
  screens?: string[];
  modes?: string[];
  elements?: string[];
  mode_contains?: string;
  any_hold?: boolean;
  reason: string | null;
  reason_takes_mode?: boolean;
}

export interface ScanRules {
  classify: ScanRule[];
  unknownReason: { nothing: string; unrecognised: string };
  channelTags: string[];
  retainedElements: Record<string, string>;
  retained: string[];
  holdLevels: string[];
  scanningState: string;
  sweepingScreens: string[];
  noRssi?: string;
}

export interface ScanState {
  state: string;
  scanning: boolean;
  reason: string | null;
  mode: string | null;
  screen: string | null;
  in_menu: boolean;
  holds: Record<string, boolean | null>;
  favorites_list: string | null;
  system: string | null;
  department: string | null;
  site: string | null;
  channel: string | null;
  frequency: string | null;
  stale: string[];
  rssi: { dbm: number | null; text: string };
  signal: number | null;
  function: boolean | null;
  recording: boolean | null;
  database_counter: number | null;
  /** Seconds since the epoch, as RadioFreq's shape has it. */
  at: number;
  /** Object identity for `movedFrom`; not part of the published shape. */
  position: (string | null)[];
}

const flag = (value: string | undefined): boolean | null => (value === "On" ? true : value === "Off" ? false : null);
/** An empty attribute means absent: the radio reports unnamed objects with Name="". */
const nonEmpty = (value: string | undefined): string | null => (value !== undefined && value !== "" ? value : null);

function ruleMatches(rule: ScanRule, screen: string | null, mode: string | null, root: XmlNode, held: string[]): boolean {
  if (screen !== null && rule.screens?.includes(screen)) return true;
  if (mode !== null && rule.modes?.includes(mode)) return true;
  if (rule.elements?.some((tag) => xmlChild(root, tag) !== undefined)) return true;
  if (rule.mode_contains !== undefined && (mode ?? "").toLowerCase().includes(rule.mode_contains)) return true;
  return Boolean(rule.any_hold && held.length);
}

function classify(rules: ScanRules, mode: string | null, screen: string | null, root: XmlNode, names: Record<string, string | null>, channel: string | null, held: string[]): { state: string; reason: string | null } {
  for (const rule of rules.classify) {
    if (!ruleMatches(rule, screen, mode, root, held)) continue;
    if (rule.state === "holding") {
      const what: Record<string, string | null> = { channel, site: names.site ?? null, department: names.department ?? null, system: names.system ?? null };
      const named = held.map((level) => (what[level] ? `${level} ${what[level]}` : level));
      return { state: "holding", reason: "Holding " + (named.length ? named.join(", ") : channel ?? names.site ?? names.system ?? "an object") };
    }
    if (rule.reason_takes_mode) return { state: rule.state, reason: `${rule.reason ?? ""} (${mode ?? screen ?? ""})` };
    return { state: rule.state, reason: rule.reason };
  }
  if (mode === null && screen === null) return { state: "unknown", reason: rules.unknownReason.nothing };
  return { state: "unknown", reason: rules.unknownReason.unrecognised.replace("{value!r}", `'${mode ?? screen ?? ""}'`) };
}

export interface FoldOptions {
  /** Names from earlier readings, for elements the radio has stopped reporting. */
  carried?: Record<string, string>;
}

export function readScanState(snapshot: Snapshot, rules: ScanRules, options: FoldOptions = {}): ScanState {
  const root = snapshot.root;
  const carried = options.carried ?? {};
  const noRssi = rules.noRssi ?? "--";
  let current: XmlNode | undefined;
  for (const tag of rules.channelTags) {
    current = xmlChild(root, tag);
    if (current) break;
  }
  const elements: Record<string, XmlNode | undefined> = {};
  const names: Record<string, string | null> = {};
  for (const [name, tag] of Object.entries(rules.retainedElements)) {
    const node = xmlChild(root, tag);
    elements[name] = node;
    names[name] = node ? nonEmpty(node.attributes.Name) : null;
  }
  const stale: string[] = [];
  for (const name of rules.retained) {
    const kept = carried[name];
    if (elements[name] === undefined && kept) {
      names[name] = kept;
      stale.push(name);
    }
  }
  const holds: Record<string, boolean | null> = {};
  for (const [name, node] of Object.entries(elements)) {
    if (name !== "favorites_list") holds[name] = node ? flag(node.attributes.Hold) : null;
  }
  holds.channel = current ? flag(current.attributes.Hold) : null;
  const channel = current ? nonEmpty(current.attributes.Name) ?? nonEmpty(current.attributes.TGID) : null;
  const siteFrequency = xmlChild(root, "SiteFrequency");
  const frequency = nonEmpty(current?.attributes.Freq) ?? nonEmpty(siteFrequency?.attributes.Freq);
  const held = rules.holdLevels.filter((level) => holds[level] === true);
  const { state, reason } = classify(rules, snapshot.mode, snapshot.screen, root, names, channel, held);
  const rssiText = snapshot.properties.Rssi ?? noRssi;
  const dbm = rssiText !== noRssi && rssiText !== "" && Number.isFinite(Number(rssiText)) ? Number(rssiText) : null;
  const signal = snapshot.properties.Sig;
  const position = [...Object.values(elements).map((n) => n?.attributes.Index ?? null), current?.attributes.Index ?? null, channel, frequency];
  return {
    state,
    scanning: state === rules.scanningState,
    reason,
    mode: snapshot.mode,
    screen: snapshot.screen,
    in_menu: state === "menu",
    holds,
    favorites_list: names.favorites_list ?? null,
    system: names.system ?? null,
    department: names.department ?? null,
    site: names.site ?? null,
    channel,
    frequency,
    stale,
    rssi: { dbm, text: rssiText },
    signal: /^-?\d+$/.test(signal ?? "") ? Number(signal) : null,
    function: flag(snapshot.properties.F),
    recording: flag(snapshot.properties.Rec),
    database_counter: snapshot.databaseCounter,
    at: snapshot.at / 1000,
    position,
  };
}

/** Sitting on one object: a channel hold or a hold mode. A system, department or site hold still sweeps. */
export function isParked(state: ScanState): boolean {
  return state.holds.channel === true || (state.mode ?? "").toLowerCase().includes(" hold");
}

/** Whether the radio is on a different object than in `other`. */
export function movedFrom(state: ScanState, other: ScanState): boolean {
  return state.position.length > 0 && other.position.length > 0 && state.position.some((v, i) => v !== other.position[i]);
}

/**
 * Per-connection memory of names from earlier readings, discarded when the database generation
 * (DB_Counter) changes. An absent counter is not a new generation: the analyze screen reports
 * no MonitorList at all.
 */
export class ScanContext {
  readonly rules: ScanRules;
  private carried: Record<string, string> = {};
  private counter: number | null = null;

  constructor(rules: ScanRules) {
    this.rules = rules;
  }

  read(snapshot: Snapshot): ScanState {
    const counter = snapshot.databaseCounter;
    if (counter !== null && counter !== this.counter) {
      if (this.counter !== null) this.carried = {};
      this.counter = counter;
    }
    const state = readScanState(snapshot, this.rules, { carried: this.carried });
    for (const name of this.rules.retained) {
      const value = (state as unknown as Record<string, unknown>)[name];
      if (typeof value === "string" && value && !state.stale.includes(name)) this.carried[name] = value;
    }
    return state;
  }

  forget(): void {
    this.carried = {};
    this.counter = null;
  }
}
