/**
 * Multi-step operations that need radio know-how. Each one confirms what it did by reading the
 * radio back, reports what it saw, and never resends a command on its own.
 *
 * Timing facts these rest on (SDS100, firmware 1.23.15): a hold engages in about 0.25 s and a
 * system hold releases in about 2 s; GSI trails the screen by about 1.5 s; a popup shows for
 * about 2 s and swallows the next key; MSI can describe the previous level right after a key;
 * switching a favorites list on or off can silence the radio for a minute or two while it loads.
 */
import { CommandRefused, CommandTimeout, ProtocolError } from "./errors.js";
import type { Scanner, Target } from "./scanner.js";
import { isParked, movedFrom, type ScanState } from "./scan-state.js";
import type { Snapshot } from "./snapshot.js";
import { xmlChild, type XmlNode } from "./xml.js";

export type HoldKind = "system" | "department" | "site" | "channel";

export interface HoldResult {
  kind: HoldKind;
  enabled: boolean;
  /** Whether the radio reported the hold in the wanted state within the timeout. */
  confirmed: boolean;
  observed: boolean | null;
  /** False when the radio already had the wanted state and nothing was sent. */
  changed: boolean;
  waited: number;
  state: ScanState;
}

/** Per hold level: the GSI element, the HLD target, and the soft key that releases it. */
const HOLD_LEVELS: Record<Exclude<HoldKind, "channel">, { tag: string; wire: string; key: string }> = {
  system: { tag: "System", wire: "SYS", key: "A" },
  department: { tag: "Department", wire: "DEPT", key: "B" },
  site: { tag: "Site", wire: "SITE", key: "B" }, // the department key with the Function layer on
};

/** GSI element of the channel being received -> HLD target. Search and weather frequencies cannot be held by index. */
const CHANNEL_HOLDS: Record<string, string> = { ConvFrequency: "CFREQ", TGID: "TGID", CcHitsChannel: "CCHIT" };

const UNNAMED_INDEX = "4294967295";

function channelHold(snapshot: Snapshot): { tag: string | null; wire: string | null } {
  for (const [tag, wire] of Object.entries(CHANNEL_HOLDS)) if (xmlChild(snapshot.root, tag)) return { tag, wire };
  if (xmlChild(snapshot.root, "System")) return { tag: null, wire: null };
  throw new ProtocolError(`the current mode reports no holdable channel; HLD takes ${Object.values(CHANNEL_HOLDS).join(", ")} and none is present`);
}

/** Reads snapshots inside the caller's transaction until `matches` holds or the window passes. */
export async function waitForSnapshot(scanner: Scanner, matches: (s: Snapshot) => boolean, options: { timeout?: number; interval?: number } = {}): Promise<Snapshot> {
  const deadline = Date.now() + (options.timeout ?? 1500);
  for (;;) {
    const observed = await scanner.snapshotNow();
    if (matches(observed) || Date.now() >= deadline) return observed;
    await new Promise((r) => setTimeout(r, options.interval ?? 50));
  }
}

/**
 * Sets or releases a hold and reports whether the radio confirmed it. HLD engages a hold; the
 * soft keys release one (site is the department key under the Function layer). A state that
 * already matches sends nothing. A release is confirmed once Hold is no longer "On" (the element
 * may disappear rather than read "Off") or, for a parked radio, once it moves to another object.
 * Runs inside its own transaction.
 */
export function applyHold(scanner: Scanner, kind: HoldKind, enabled: boolean, options: { timeout?: number } = {}): Promise<HoldResult> {
  const timeout = options.timeout ?? 3000;
  return scanner.transaction(async () => {
    const current = await scanner.snapshotNow();
    const before = scanner.fold(current);
    let tag: string | null;
    let wire: string | null;
    let key: string;
    if (kind === "channel") {
      ({ tag, wire } = channelHold(current));
      key = "C";
    } else {
      ({ tag, wire, key } = HOLD_LEVELS[kind]);
    }
    const item = tag ? xmlChild(current.root, tag) : undefined;
    const reported = item?.attributes.Hold;
    if (kind !== "channel" && reported !== "On" && reported !== "Off") throw new ProtocolError(`${tag ?? kind} hold state is not reported in the current mode`);
    const done = (confirmed: boolean, observed: boolean | null, changed: boolean, waited: number, state: ScanState): HoldResult => ({ kind, enabled, confirmed, observed, changed, waited, state });
    if ((reported === "On" || reported === "Off") && (reported === "On") === enabled) return done(true, enabled, false, 0, before);
    if (kind === "channel" && !item && !enabled) return done(true, false, false, 0, before);
    const index = item?.attributes.Index ?? "";
    // A channel with no index (none reported, or the unnamed sentinel) is held with the Channel key, as on the front panel.
    const byKey = !enabled || (kind === "channel" && (!index || index === UNNAMED_INDEX));
    if (!byKey) {
      if (index === UNNAMED_INDEX && kind !== "department") throw new ProtocolError(`no current ${kind} index is available`);
      let parent = "";
      if (kind === "department") {
        parent = xmlChild(current.root, "System")?.attributes.Index ?? "";
        if (index === UNNAMED_INDEX && !parent) throw new ProtocolError("an unnamed department needs its parent system");
      }
      const target: Target = { kind: wire as string, index, parent, databaseCounter: current.databaseCounter };
      await scanner.send("HLD", scanner.targetFields(target, "HLD"));
    } else {
      const fn = current.properties.F;
      if (fn !== "On" && fn !== "Off") throw new ProtocolError("the Function key state is not reported; use the keypad");
      if ((fn === "On") !== (kind === "site")) {
        await scanner.send("KEY", ["F", "P"]);
        const wanted = kind === "site" ? "On" : "Off";
        const layer = await waitForSnapshot(scanner, (s) => s.properties.F === wanted);
        if (layer.properties.F !== wanted) throw new ProtocolError("the Function layer did not change; no hold key was sent");
      }
      await scanner.send("KEY", [key, "P"]);
      // System, Dept and Channel release on a second press within 2 s; a single press only selects the level
      // again (the owner, 2026-10-03). A site hold goes on and off with Func then the key.
      if (!enabled && kind !== "site") await scanner.send("KEY", [key, "P"]);
    }
    const started = Date.now();
    const deadline = started + timeout;
    let observed = before;
    for (;;) {
      observed = scanner.fold(await scanner.snapshotNow());
      const held = observed.holds[kind];
      const ok = enabled ? held === true : held !== true || (isParked(before) && movedFrom(observed, before));
      const now = Date.now();
      if (ok) return done(true, held ?? null, true, now - started, observed);
      if (now >= deadline) return done(false, held ?? null, true, now - started, observed);
      await new Promise((r) => setTimeout(r, Math.min(200, deadline - now)));
    }
  });
}

export interface ResumeResult {
  changed: boolean;
  confirmed: boolean;
  steps: string[];
  elapsed: number;
  state: ScanState;
}

/**
 * Returns the radio to scanning: nothing is sent if it already is; otherwise menus, analyses,
 * replays and holds are peeled off one layer at a time, outermost first (only the outermost is
 * visible), each confirmed with GSI, with a mode jump as the last resort.
 */
export function resumeScan(scanner: Scanner, options: { timeout?: number } = {}): Promise<ResumeResult> {
  const timeout = options.timeout ?? 8000;
  if (!(timeout > 0 && timeout <= 60_000)) throw new ProtocolError("resumeScan: timeout is 1 to 60000 ms");
  return scanner.transaction(async () => {
    const started = Date.now();
    const deadline = started + timeout;
    const read = async () => scanner.fold(await scanner.snapshotNow());
    const settle = async (): Promise<ScanState> => {
      const until = Date.now() + Math.max(500, Math.min(3000, deadline - Date.now()));
      for (;;) {
        const observed = await read();
        const left = until - Date.now();
        if (observed.scanning || left <= 0) return observed;
        await new Promise((r) => setTimeout(r, Math.min(200, left)));
      }
    };
    const done = (changed: boolean, state: ScanState, steps: string[]): ResumeResult => ({ changed, confirmed: state.scanning, steps, elapsed: Date.now() - started, state });
    let state = await read();
    if (state.scanning) return done(false, state, []);
    const steps: string[] = [];
    const sweeping = scanner.data.scanRules.sweepingScreens;
    while (Date.now() < deadline && steps.length < 4) {
      if (state.state === "menu") {
        await scanner.send("MSB", ["", "RETURN_PREVOUS_MODE"]);
        steps.push("exit the menu");
      } else if (state.state === "analysis") {
        await scanner.send("KEY", ["A", "P"]);
        steps.push("leave the analysis");
      } else if (state.state === "replay") {
        await scanner.send("KEY", ["Y", "P"]); // Menu does nothing in a replay; the Replay key ends it
        steps.push("leave the replay");
      } else if (state.state === "holding") {
        // Only on sweeping screens, where the soft keys are System, Department and Channel. Innermost first.
        if (!state.screen || !sweeping.includes(state.screen)) break;
        if (state.holds.channel === true) {
          await scanner.send("KEY", ["C", "P"]);
          steps.push("release the channel hold");
        } else {
          const level = (["site", "department", "system"] as const).find((k) => state.holds[k] === true);
          if (!level) break;
          await releaseInTransaction(scanner, level);
          steps.push(`release the ${level} hold`);
        }
      } else break;
      state = await settle();
      if (state.scanning) return done(true, state, steps);
    }
    // Still not scanning: the mode jump restarts the sweep, the last resort.
    await scanner.send("JPM", ["SCN_MODE", 4294967295]);
    steps.push("jump to scan mode");
    state = await settle();
    return done(true, state, steps);
  });
}

/** Releases a system, department or site hold by its soft key; the caller holds the transaction. */
async function releaseInTransaction(scanner: Scanner, kind: Exclude<HoldKind, "channel">): Promise<void> {
  const current = await scanner.snapshotNow();
  const fn = current.properties.F;
  if (fn !== "On" && fn !== "Off") throw new ProtocolError("the Function key state is not reported");
  if ((fn === "On") !== (kind === "site")) {
    await scanner.send("KEY", ["F", "P"]);
    await waitForSnapshot(scanner, (s) => s.properties.F === (kind === "site" ? "On" : "Off"));
  }
  await scanner.send("KEY", [HOLD_LEVELS[kind].key, "P"]);
  if (kind !== "site") await scanner.send("KEY", [HOLD_LEVELS[kind].key, "P"]); // the second press, within 2 s, releases
}

export interface MonitorItem {
  index: string;
  name: string;
  value: string;
  /** True for On, false for Off, null for anything else (never guessed). */
  enabled: boolean | null;
}

export function monitorItem(item: XmlNode): MonitorItem {
  const value = item.attributes.Value ?? "";
  const enabled = ["On", "ON", "on"].includes(value) ? true : ["Off", "OFF", "off"].includes(value) ? false : null;
  return { index: item.attributes.Index ?? "", name: item.attributes.Name ?? "", value, enabled };
}

/** Reads the Select Lists to Monitor menu (every favorites list, quick key or not), then backs out. */
export async function monitorLists(scanner: Scanner): Promise<MonitorItem[]> {
  await scanner.openMenu("MONITOR_LIST");
  try {
    const level = await scanner.menu();
    return (level?.children ?? []).filter((c) => c.tag === "MenuItem").map(monitorItem);
  } finally {
    await scanner.menuBack({ exitMenu: true });
  }
}

export interface MonitorOutcome extends MonitorItem {
  changed: boolean;
  confirmed: boolean;
  reconciled: boolean;
  message: string | null;
  waited: number;
  polls: number;
}

/**
 * Switches a favorites list on or off through the monitor menu and waits for the radio to report
 * it. The radio answers MSV only when the load finishes (up to a minute or two), so the reply is
 * abandoned and the menu is polled instead. Selecting toggles, so a list already in the wanted
 * state is left alone. If the menu never confirms, the state is reconciled from what the radio
 * is scanning. `observe` receives progress.
 */
export async function setListMonitor(
  scanner: Scanner,
  index: string | number,
  enabled: boolean,
  options: { timeout?: number; interval?: number; reconcile?: number; acknowledge?: number; observe?: (progress: { name?: string; message?: string }) => void } = {},
): Promise<MonitorOutcome> {
  const timeout = options.timeout ?? 90_000;
  const interval = options.interval ?? 1000;
  const acknowledge = options.acknowledge ?? 500;
  const say = options.observe ?? (() => undefined);
  const wanted = String(index);
  const poll = async (): Promise<Map<string, MonitorItem>> => {
    try {
      const level = await scanner.menu({ onTimeout: "abandon", timeout: acknowledge * 4 });
      if (!level) return new Map();
      return new Map(level.children.filter((c) => c.tag === "MenuItem").map(monitorItem).map((m) => [m.index, m]));
    } catch (e) {
      if (e instanceof CommandTimeout || e instanceof ProtocolError) return new Map();
      throw e;
    }
  };
  await scanner.openMenu("MONITOR_LIST");
  let outcome: MonitorOutcome;
  try {
    const items = await poll();
    const item = items.get(wanted);
    if (!item) throw new ProtocolError(`the monitor menu has no list with index ${wanted}`);
    say({ name: item.name });
    if (item.enabled === enabled) return { ...item, changed: false, confirmed: true, reconciled: false, message: null, waited: 0, polls: 0 };
    try {
      // Short on purpose: an outstanding request holds the wire, and a large list is not answered until loaded.
      await scanner.setMenuValue(wanted, { timeout: acknowledge, onTimeout: "abandon" });
    } catch (e) {
      if (!(e instanceof CommandTimeout)) throw e;
      say({ message: e.message }); // expected for a big list: loading, not lost
    }
    const result = await scanner.confirm((seen: Map<string, MonitorItem>) => seen.get(wanted)?.enabled === enabled, { timeout, interval, read: poll });
    const after = result.observed.get(wanted) ?? item;
    outcome = { ...after, changed: result.confirmed, confirmed: result.confirmed, reconciled: false, message: null, waited: result.waited, polls: result.polls };
  } finally {
    // The radio answers nothing, the exit included, until a load is done: retry the exit with short waits.
    if (!(await leaveMenu(scanner, { timeout, interval }))) say({ message: "The radio did not answer the request to leave its menu." });
  }
  if (!outcome.confirmed && (options.reconcile ?? 20_000) > 0) {
    say({ message: "The menu did not confirm; reconciling from what the radio is scanning." });
    const r = await reconcileMonitor(scanner, outcome.name, { timeout: options.reconcile ?? 20_000, interval });
    outcome = { ...outcome, enabled: r.enabled, reconciled: r.reconciled, message: r.message };
  }
  return outcome;
}

/** Exits the menu, retrying until the radio answers; any reply, a refusal included, means it is out. */
export async function leaveMenu(scanner: Scanner, options: { timeout?: number; interval?: number; patience?: number } = {}): Promise<boolean> {
  const patience = options.patience ?? 3000;
  const deadline = Date.now() + Math.max(patience, Math.min(options.timeout ?? 90_000, 120_000));
  for (;;) {
    try {
      await scanner.menuBack({ exitMenu: true, timeout: patience, onTimeout: "abandon" });
      return true;
    } catch (e) {
      if (e instanceof CommandRefused) return true;
      if (!(e instanceof CommandTimeout)) throw e;
    }
    if (Date.now() >= deadline) return false;
    await new Promise((r) => setTimeout(r, options.interval ?? 1000));
  }
}

/**
 * Infers whether a list is enabled from the favorites list the radio reports scanning. Landing on
 * it means on. Cycling back to a list already seen without landing on it means off, or that
 * everything in it is avoided; the message says so.
 */
export async function reconcileMonitor(scanner: Scanner, name: string, options: { timeout?: number; interval?: number } = {}): Promise<{ enabled: boolean | null; reconciled: boolean; message: string }> {
  if (!name) return { enabled: null, reconciled: false, message: "The radio does not name that list, so its state could not be reconciled." };
  const seen: string[] = [];
  const landed = (state: ScanState) => {
    const current = state.favorites_list;
    if (current && seen[seen.length - 1] !== current) seen.push(current);
    return current === name || seen.length > new Set(seen).size;
  };
  const result = await scanner.confirm(landed, { timeout: options.timeout ?? 20_000, interval: options.interval ?? 1000 });
  if (result.observed.favorites_list === name) return { enabled: true, reconciled: true, message: `The radio is scanning ${name}, so it is on.` };
  if (!seen.length) return { enabled: null, reconciled: false, message: "The radio is not reporting a favorites list, so nothing could be reconciled." };
  const listed = [...new Set(seen)].join(", ");
  const cycled = seen.length > new Set(seen).size;
  return {
    enabled: false,
    reconciled: true,
    message:
      (cycled ? `The radio came back round through ${listed} without landing on ${name}` : `The radio spent ${Math.round(result.waited / 1000)} s on ${listed} and never landed on ${name}`) +
      `, so ${name} is not being scanned, unless everything in it is avoided.`,
  };
}

/**
 * Flips an On/Off row (Select Service Types, Select Lists to Monitor) by moving the radio's
 * cursor to it with MSV, reading the screen back to check the row's name, and pressing E.
 * A `---` row (a type with no channels) is not switched. Returns the row's new value as read
 * back from the menu, or null when the menu did not report it.
 */
export async function switchOnOffRow(scanner: Scanner, rowName: string, options: { timeout?: number } = {}): Promise<{ before: string | null; after: string | null; switched: boolean }> {
  return scanner.transaction(async () => {
    const level = await scanner.menuNow();
    const row = level?.children.find((c) => c.tag === "MenuItem" && c.attributes.Name === rowName);
    if (!row) throw new ProtocolError(`the menu has no row named ${JSON.stringify(rowName)}`);
    const before = row.attributes.Value ?? null;
    if (before === "---") return { before, after: before, switched: false };
    const index = row.attributes.Index ?? "";
    await scanner.send("MSV", ["", index]);
    const deadline = Date.now() + (options.timeout ?? 3000);
    for (;;) {
      const again = await scanner.menuNow();
      const now = again?.children.find((c) => c.tag === "MenuItem" && c.attributes.Name === rowName);
      const after = now?.attributes.Value ?? null;
      if (after !== before || Date.now() >= deadline) return { before, after, switched: after !== before && after !== null };
      await new Promise((r) => setTimeout(r, 200));
    }
  });
}

// Audio feed -------------------------------------------------------------------------------------

/** One recording fed out by the radio, whole. */
export interface Recording {
  /** The radio's file name, `yyyy-MM-dd_HH-mm-ss.wav`. */
  name: string;
  /** Its size as INFO gave it, in bytes. */
  size: number;
  /** INFO's date, `MM/dd/yyyy HH:mm:ss`, on the radio's clock. */
  date: string;
  /** The WAV file. */
  wav: Uint8Array;
}

/**
 * Waits while the radio hears a transmission (the pushed status says Mute="Unmute"): a command then makes
 * it beep, and the beep ends up in the recording (the owner, 2026-10-05). With no push running there is
 * nothing to go by, and no wait.
 */
async function quietMoment(scanner: Scanner, mostMs = 120_000): Promise<void> {
  const until = Date.now() + mostMs;
  while (Date.now() < until && scanner.pushedSnapshot()?.properties.Mute === "Unmute") await new Promise((r) => setTimeout(r, 100));
}

// A radio that does not answer an AUF request is let go (its late reply is dropped), not taken for a lost link
const ask = (scanner: Scanner, fields: string[]) => scanner.connection.requestTab(fields, { onTimeout: "abandon" });

const feedFields = (frame: { command: string; fields: string[] } | null): string[] => (frame?.command === "AUF" ? frame.fields.slice(0, -1) : []);

/** The audio feed (AUF STS): on, off, or null when the radio does not say. */
export async function audioFeedState(scanner: Scanner): Promise<boolean | null> {
  const f = feedFields(await ask(scanner, ["AUF", "STS"]));
  return f[0] === "STS" && (f[1] === "ON" || f[1] === "OFF") ? f[1] === "ON" : null;
}

/**
 * Turns the HomePatrol audio feed on or off (AUF STS). While it is on, the radio's Replay and User
 * Rec are off, and each recording `pullRecording` takes is deleted from the radio.
 */
export async function setAudioFeed(scanner: Scanner, on: boolean): Promise<void> {
  // STS ON can take several seconds to answer (measured 2026-10-06)
  const f = feedFields(await scanner.connection.requestTab(["AUF", "STS", on ? "ON" : "OFF"], { onTimeout: "abandon", timeout: 15_000 }));
  if (f[0] !== "STS" || f[1] !== "OK") throw new CommandRefused("AUF", f[1] === "NG" ? "NG" : "ERR", undefined, `STS ${on ? "ON" : "OFF"} answered ${f.join(" ") || "nothing"}${on ? "; the radio must be scanning, not in a menu" : ""}`);
}

/**
 * The next recording off the radio through the audio feed, or null when none is waiting. Measured on
 * an SDS100 1.23.15 (2026-10-05), as HPe-rc runs it: INFO names the file; INFO ACK (no reply) accepts
 * it; DATA sends block 1 and each DATA ACK the next, 2048 bytes as hex, until EOT; a last DATA ACK
 * closes it, and the radio deletes it. A transfer left open (INFO answers NG or ERR with the feed on) is
 * cleared with STS OFF then ON; with the feed off the pull is refused. Each exchange is its own request, so other commands go between blocks.
 */
/** What INFO says of the next recording, waiting on the radio. */
export interface RecordingInfo {
  name: string;
  size: number;
  /** As the radio writes it: MM/dd/yyyy HH:mm:ss, by the radio's clock. */
  date: string;
}

/**
 * INFO for the next recording, opening its transfer. A transfer left open (INFO answers NG or ERR with
 * the feed on; also after any INFO not followed through) is cleared with STS OFF then ON.
 */
async function nextInfo(scanner: Scanner): Promise<string[]> {
  await quietMoment(scanner);
  let info = feedFields(await ask(scanner, ["AUF", "INFO"]));
  if (info[0] === "INFO" && (info[1] === "NG" || info[1] === "ERR")) {
    // NG while the feed is off; otherwise a transfer was left open
    if ((await audioFeedState(scanner)) === false) throw new CommandRefused("AUF", "NG", undefined, "the audio feed is off: turn it on first (AUF STS ON)");
    await resetFeed(scanner);
    info = feedFields(await ask(scanner, ["AUF", "INFO"]));
  }
  if (info[0] !== "INFO" || info[1] === "NG" || info[1] === "ERR") throw new ProtocolError(`AUF INFO answered ${info.join(" ") || "nothing"}`);
  return info;
}

const resetFeed = async (scanner: Scanner) => {
  await setAudioFeed(scanner, false);
  await setAudioFeed(scanner, true);
};

const infoOf = (info: string[]): RecordingInfo => ({ name: info[1] ?? "", size: Number(info[2] ?? 0), date: info[3] ?? "" });

/**
 * The next recording's name, size and time, without taking it, or null when none is waiting. The radio
 * hands recordings out oldest first (measured on an SDS100 1.23.15, 2026-10-06), so this is the oldest
 * one it holds. INFO opens a transfer, so the feed is turned off and on again after it: a second INFO
 * names the same file.
 */
export async function peekRecording(scanner: Scanner): Promise<RecordingInfo | null> {
  const info = await nextInfo(scanner);
  if (!info[1]) return null;
  await resetFeed(scanner);
  return infoOf(info);
}

/**
 * Drops the next recording without sending it (INFO, then INFO CAN, which gets no reply), or null when
 * none is waiting, or, with `before`, when the next one is not older than that. Measured on an SDS100 1.23.15 (2026-10-06): the next INFO names the file after it.
 */
export async function skipRecording(scanner: Scanner, options: { before?: string } = {}): Promise<RecordingInfo | null> {
  const info = await nextInfo(scanner);
  if (!info[1]) return null;
  // only one from before then (yyyyMMddHHmmss by the radio's clock): a newer one is left, its transfer closed
  if (options.before && !(startedAt(info[1]) < options.before)) {
    await resetFeed(scanner);
    return null;
  }
  await scanner.connection.requestTab(["AUF", "INFO", "CAN"], { response: false });
  return infoOf(info);
}

/** When a recording started, from the radio's name for it (2026-10-05_21-51-47.wav), as yyyyMMddHHmmss; "" when the name says nothing. */
export const startedAt = (name: string): string => /^(\d{4})-(\d{2})-(\d{2})_(\d{2})-(\d{2})-(\d{2})/.exec(name)?.slice(1).join("") ?? "";

export async function pullRecording(scanner: Scanner, options: { retries?: number } = {}): Promise<Recording | null> {
  const retries = options.retries ?? 3;
  const info = await nextInfo(scanner);
  if (!info[1]) return null;
  // A fast status push tears into the 4 KB DATA replies (measured 2026-10-06: hundreds of torn lines a
  // minute at PSI,100). Once a second still tells quietMoment when a transmission starts.
  const pushWas = scanner.pushing;
  const slowed = pushWas > 0 && pushWas < PULL_PUSH_MS;
  if (slowed) await scanner.push(PULL_PUSH_MS);
  try {
    return await transfer(scanner, info, retries);
  } finally {
    // put back unless someone set another interval meanwhile
    if (slowed && scanner.pushing === PULL_PUSH_MS) await scanner.push(pushWas).catch(() => undefined);
  }
}

/** The status push's interval while a recording comes through the audio feed. */
const PULL_PUSH_MS = 1000;

async function transfer(scanner: Scanner, info: string[], retries: number): Promise<Recording> {
  const conn = scanner.connection;
  const [, name = "", sizeText = "0", date = ""] = info;
  await conn.requestTab(["AUF", "INFO", "ACK"], { response: false });
  const chunks: Uint8Array[] = [];
  let expected = 1;
  let reply = await ask(scanner, ["AUF", "DATA"]);
  for (;;) {
    let fields = feedFields(reply);
    for (let attempt = 0; ; attempt++) {
      if (fields[0] === "DATA" && fields[1] === "EOT") {
        await conn.requestTab(["AUF", "DATA", "ACK"], { response: false });
        const wav = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
        let at = 0;
        for (const c of chunks) {
          wav.set(c, at);
          at += c.length;
        }
        return { name, size: Number(sizeText), date, wav };
      }
      const good = reply?.checksumOk !== false && fields[0] === "DATA" && fields.length === 3 && /^\d+$/.test(fields[1] ?? "") && /^(?:[0-9A-Fa-f]{2})*$/.test(fields[2] ?? "");
      if (good) break;
      if (attempt >= retries) {
        await ask(scanner, ["AUF", "DATA", "CAN"]).catch(() => null);
        const got = fields.length ? `${fields.slice(0, 2).join(" ")}${fields[2] !== undefined ? ` and ${fields[2].length} characters` : ""} (${fields.length} fields, checksum ${reply?.checksumOk === false ? "wrong" : "ok"})` : "nothing";
        throw new ProtocolError(`AUF DATA block ${expected} could not be read: the radio sent ${got}`);
      }
      // a garbled block is asked for again (HP1 V2.05: NAK <block>)
      reply = await ask(scanner, ["AUF", "DATA", "NAK", String(expected)]);
      fields = feedFields(reply);
    }
    const hex = fields[2] as string;
    const block = new Uint8Array(hex.length / 2);
    for (let i = 0; i < block.length; i++) block[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    chunks.push(block);
    expected = (Number(fields[1]) % 255) + 1;
    await quietMoment(scanner);
    reply = await ask(scanner, ["AUF", "DATA", "ACK"]);
  }
}
