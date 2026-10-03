/**
 * The recorder: builds a scenario from a real radio by walking its lists with GLT, so the
 * emulator can stand in for that radio later. Read-only (GLT, VOL, SQL, MDL, VER only). Names
 * are replaced with generic ones unless asked otherwise, because a scenario that leaves the
 * owner's machine must not carry the owner's list, system, site, department or channel names.
 */
import type { Scanner } from "../core/scanner.js";
import type { XmlNode } from "../core/xml.js";
import type { Scenario, ScenarioChannel, ScenarioDepartment, ScenarioList, ScenarioSite, ScenarioSystem } from "./scenario.js";

export interface RecordOptions {
  /** Replace every name with a generic one (List 1, System 1, ...). Default true. */
  scrubNames?: boolean;
  log?: (line: string) => void;
}

const attr = (n: XmlNode, ...names: string[]): string => {
  for (const name of names) {
    const v = n.attributes[name];
    if (v !== undefined) return v;
  }
  return "";
};

/** Walks favorites lists, systems, sites, departments and channels and returns a scenario. */
export async function recordScenario(scanner: Scanner, options: RecordOptions = {}): Promise<Scenario> {
  const scrub = options.scrubNames ?? true;
  const log = options.log ?? (() => undefined);
  const counters = { list: 0, system: 0, site: 0, department: 0, channel: 0 };
  const name = (kind: keyof typeof counters, real: string): string => {
    counters[kind] += 1;
    const generic = { list: "List", system: "System", site: "Site", department: "Department", channel: "Channel" }[kind];
    return scrub ? `${generic} ${counters[kind]}` : real;
  };
  // A long list needs more than the connection's default timeout; set that on the connection.
  const items = async (kind: string, parent?: number) => (await scanner.listItems(kind, parent)).filter((n) => n.tag !== "Footer");

  const identity = await scanner.identity();
  const volume = await scanner.level("VOL");
  const squelch = await scanner.level("SQL");
  const lists: ScenarioList[] = [];
  for (const fl of await items("FL")) {
    const flIndex = Number(attr(fl, "Index"));
    const list: ScenarioList = { name: name("list", attr(fl, "Name")), monitor: attr(fl, "Monitor") === "On", systems: [] };
    const qk = attr(fl, "Q_Key");
    if (qk && qk !== "None") list.quickKey = qk;
    const nt = attr(fl, "N_Tag");
    if (nt && nt !== "None") list.numberTag = nt;
    log(`list ${list.name} (${attr(fl, "Name").length} chars) monitor=${String(list.monitor)}`);
    for (const sys of await items("SYS", flIndex)) {
      const sysIndex = Number(attr(sys, "Index"));
      // The specification prints the attribute as Type; the owner's radio has not been read yet, so both spellings are accepted.
      const system: ScenarioSystem = { name: name("system", attr(sys, "Name")), type: attr(sys, "SystemType", "Type") || "Conventional", departments: [] };
      const sqk = attr(sys, "Q_Key");
      if (sqk && sqk !== "None") system.quickKey = sqk;
      const trunked = system.type !== "Conventional";
      if (trunked) {
        const sites: ScenarioSite[] = [];
        for (const site of await items("SITE", sysIndex)) {
          const siteIndex = Number(attr(site, "Index"));
          const freqs = (await items("SFREQ", siteIndex)).map((f) => attr(f, "Freq").replace(/MHz$/, "").trim()).filter(Boolean);
          sites.push({ name: name("site", attr(site, "Name")), frequencies: freqs });
        }
        system.sites = sites;
      }
      for (const dept of await items("DEPT", sysIndex)) {
        const deptIndex = Number(attr(dept, "Index"));
        const department: ScenarioDepartment = { name: name("department", attr(dept, "Name")), channels: [] };
        for (const ch of await items(trunked ? "TGID" : "CFREQ", deptIndex)) {
          const channel: ScenarioChannel = { name: name("channel", attr(ch, "Name")) };
          if (trunked) channel.tgid = attr(ch, "TGID");
          else {
            channel.frequency = attr(ch, "Freq").replace(/MHz$/, "").trim();
            const mod = attr(ch, "Mod");
            if (mod) channel.modulation = mod;
          }
          const svc = attr(ch, "SvcType");
          if (svc) channel.serviceType = svc;
          department.channels.push(channel);
        }
        system.departments.push(department);
      }
      list.systems.push(system);
    }
    lists.push(list);
  }
  return {
    version: 1,
    origin: "recorded",
    model: "SDS100",
    firmware: identity.firmware,
    lists,
    settings: { volume, squelch },
  };
}
