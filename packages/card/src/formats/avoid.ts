/**
 * `HPDB/s_nnnnnn.avd`: the permanent avoids of one state of the full database (FS2 p.3, p.45). The
 * database records themselves always say Avoid Off; avoiding is done here (FS2 p.11-17).
 *
 * FS2 p.45 gives four row forms:
 * - `Avoid StateId SystemId DeptId ChannelId`: a channel (conventional frequency or TGID);
 * - `Avoid StateId SystemId DeptId`: a department;
 * - `Avoid StateId SystemId SiteId`: a site;
 * - `Avoid StateId SystemId`: a system.
 * The third id's keyword (`CGroupId=`, `TGroupId=` or `SiteId=`) tells a department from a site.
 */
import { headerRecords, splitHeader } from "../card/header.js";
import { idValue, newTabDocument, parseTabDocument, serializeTabDocument, type TabRecord } from "./tab.js";

export interface AvoidEntry {
  stateId: number;
  /** `TrunkId=n`, `CountyId=n` or `AgencyId=n`, as written */
  systemId: string;
  /** a department (`CGroupId=`, `TGroupId=`) or a site (`SiteId=`), as written */
  partId?: string;
  /** a channel (`CFreqId=`, `Tid=`, ...), as written */
  channelId?: string;
}

/** What an entry avoids, from how many ids it has and the keyword of the third (FS2 p.45). */
export function avoidKind(e: AvoidEntry): "system" | "site" | "department" | "channel" {
  if (e.channelId) return "channel";
  if (!e.partId) return "system";
  return e.partId.startsWith("SiteId=") ? "site" : "department";
}

export function parseAvoidFile(text: string): AvoidEntry[] {
  const out: AvoidEntry[] = [];
  for (const r of splitHeader(parseTabDocument(text)).body) {
    if (r.tag !== "Avoid") continue;
    const [state, system, part, channel] = r.fields;
    if (!system) continue;
    const e: AvoidEntry = { stateId: idValue(state), systemId: system };
    if (part) e.partId = part;
    if (channel) e.channelId = channel;
    out.push(e);
  }
  return out;
}

export function serializeAvoidFile(entries: readonly AvoidEntry[]): string {
  const records: TabRecord[] = entries.map((e) => ({
    tag: "Avoid",
    fields: [`StateId=${e.stateId}`, e.systemId, ...(e.partId ? [e.partId] : []), ...(e.partId && e.channelId ? [e.channelId] : [])],
  }));
  return serializeTabDocument(newTabDocument([...headerRecords(), ...records]));
}
