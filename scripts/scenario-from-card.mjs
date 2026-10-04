#!/usr/bin/env node
// Builds an emulator scenario from the files on a card (or a copy of one): the favorites index,
// every favorites list, and the profile's service types. The result is what the radio has loaded,
// in the emulator's scenario format, so the emulator scans the same lists, systems, sites,
// departments and channels as the real radio.
//
//   npx tsx scripts/scenario-from-card.mjs --card local/card --out local/scenario.json [--scrub]
//
// A scenario built from a real card carries the owner's names; keep it under local/ (ignored by
// git and by the publish check) unless --scrub replaced every name with a generic one.

import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { CONVENTIONAL, C_FREQ, C_GROUP, CUSTOM_SERVICE_TYPE, SERVICE_TYPE, SITE, TGID, TRUNK, T_FREQ, T_GROUP, flistField, getField, hzToMhzText, parseFList, parseHpdFile, parseHzField, parseTabDocument } from "../packages/card/src/index.ts";

/** Reads a card folder: `FavoriteLists/f_list.cfg` and `f_nnnnnn.hpd`, and `Profile/Preset/profile.cfg`; `.txt` suffixes (the fixture card) are accepted. */
export function readCardFolder(dir) {
  const read = (...parts) => {
    for (const p of [join(dir, ...parts), join(dir, ...parts) + ".txt"]) if (existsSync(p)) return readFileSync(p, "latin1");
    return null;
  };
  const listDirs = ["FavoriteLists", "favorites_lists"].map((d) => join(dir, d)).filter((d) => existsSync(d));
  const listDir = listDirs[0] ?? dir;
  const hpd = {};
  for (const name of readdirSync(listDir)) {
    const m = /^(f_\d{6}\.hpd)(\.txt)?$/i.exec(name);
    if (m) hpd[m[1].toLowerCase()] = readFileSync(join(listDir, name), "latin1");
  }
  const flist = read("FavoriteLists", "f_list.cfg") ?? read("favorites_lists", "f_list.cfg") ?? read("f_list.cfg");
  const profile = read("Profile", "Preset", "profile.cfg") ?? read("profile.cfg");
  return { flist, hpd, profile };
}

/** FS2's system type words to the SystemType GSI prints (measured for P25 Trunk; the rest inferred from the specification's vocabulary). */
export function gsiSystemType(fileType) {
  const t = fileType.trim();
  if (/^conventional$/i.test(t) || t === "") return "Conventional";
  if (/^p25/i.test(t)) return "P25 Trunk";
  if (/^dmr|^mototrbo/i.test(t)) return "DMR"; // before Motorola: MotoTrbo is DMR
  if (/^mot/i.test(t)) return "Motorola";
  if (/^edacs/i.test(t)) return "EDACS";
  if (/^ltr/i.test(t)) return "LTR";
  if (/^nxdn/i.test(t)) return "NXDN";
  return t;
}

const field = (rec, schema, key) => {
  try {
    return getField(rec, schema, key);
  } catch {
    return "";
  }
};
const mhz = (fileField) => {
  const hz = parseHzField(fileField);
  return hz > 0 ? hzToMhzText(hz) : "";
};
const quickKey = (v) => (v && !/^(off|none|-)$/i.test(v) ? String(Number(v)) : undefined);
const on = (v) => /^on$/i.test(v);

/** Turns the files into a scenario. `scrub` replaces every name with a generic one. */
export function scenarioFromFiles(files, options = {}) {
  const scrub = options.scrub ?? false;
  const counters = { list: 0, system: 0, site: 0, department: 0, channel: 0 };
  const name = (kind, real) => {
    counters[kind] += 1;
    return scrub ? `${{ list: "List", system: "System", site: "Site", department: "Department", channel: "Channel" }[kind]} ${counters[kind]}` : real;
  };
  const seenTypes = new Map();
  const lists = [];
  const flist = files.flist ? parseFList(files.flist) : { entries: [] };
  for (const entry of flist.entries) {
    const fileName = flistField(entry, "fileName").toLowerCase();
    const text = files.hpd[fileName];
    if (!text) continue;
    const list = { name: name("list", flistField(entry, "name")), monitor: on(flistField(entry, "monitor")), systems: [] };
    const qk = quickKey(flistField(entry, "quickKey"));
    if (qk !== undefined) list.quickKey = qk;
    const nt = quickKey(flistField(entry, "numberTag"));
    if (nt !== undefined) list.numberTag = nt;
    const hpd = parseHpdFile(text);
    for (const sys of hpd.systems) {
      const trunked = sys.rec.tag === "Trunk";
      const schema = trunked ? TRUNK : CONVENTIONAL;
      const fileType = field(sys.rec, schema, "systemType");
      seenTypes.set(fileType, (seenTypes.get(fileType) ?? 0) + 1);
      const system = { name: name("system", field(sys.rec, schema, "name")), type: gsiSystemType(fileType), departments: [] };
      const sqk = quickKey(field(sys.rec, schema, "quickKey"));
      if (sqk !== undefined) system.quickKey = sqk;
      const snt = quickKey(field(sys.rec, schema, "numberTag"));
      if (snt !== undefined) system.numberTag = snt;
      if (on(field(sys.rec, schema, "avoid"))) system.avoid = true;
      if (trunked) {
        system.sites = sys.sites.map((site) => {
          const out = { name: name("site", field(site.rec, SITE, "name")), frequencies: site.freqs.map((f) => mhz(field(f, T_FREQ, "frequency"))).filter(Boolean) };
          const k = quickKey(field(site.rec, SITE, "quickKey"));
          if (k !== undefined) out.quickKey = k;
          const nac = field(site.rec, SITE, "nac").trim();
          // The file writes "Srch" for a site whose NAC is searched (seen on a real card); the radio prints "NAC Search".
          if (nac === "" || /^s(ea)?rch$/i.test(nac)) out.nacSearch = true;
          else out.nac = nac.replace(/h$/i, "");
          if (on(field(site.rec, SITE, "avoid"))) out.avoid = true;
          return out;
        });
      }
      for (const group of sys.groups) {
        const gschema = trunked ? T_GROUP : C_GROUP;
        const department = { name: name("department", field(group.rec, gschema, "name")), channels: [] };
        const dqk = quickKey(field(group.rec, gschema, "quickKey"));
        if (dqk !== undefined) department.quickKey = dqk;
        if (on(field(group.rec, gschema, "avoid"))) department.avoid = true;
        for (const ch of group.channels) {
          const cschema = trunked ? TGID : C_FREQ;
          const channel = { name: name("channel", field(ch, cschema, "name")) };
          if (trunked) channel.tgid = field(ch, TGID, "tgid").trim();
          else {
            channel.frequency = mhz(field(ch, C_FREQ, "frequency"));
            const mod = field(ch, C_FREQ, "modulation").trim();
            if (mod) channel.modulation = mod;
          }
          const svc = field(ch, cschema, "serviceType").trim();
          if (svc) channel.serviceType = svc;
          const delay = field(ch, cschema, "delay").trim();
          if (delay) channel.delay = delay;
          if (on(field(ch, cschema, "priority"))) channel.priority = true;
          for (const key of ["alertTone", "alertVolume", "alertColor", "alertPattern"]) {
            const value = field(ch, cschema, key).trim();
            if (value && value !== "Off" && !(key === "alertVolume" && value === "Auto") && !(key === "alertPattern" && value === "On")) channel[key] = value;
          }
          if (on(field(ch, cschema, "avoid"))) channel.avoid = true;
          department.channels.push(channel);
        }
        system.departments.push(department);
      }
      list.systems.push(system);
    }
    lists.push(list);
  }
  // Service types: the profile's 37 flags, then the custom record's 10, in SVC slot order (PST1..PST37, CST1..CST10).
  let services;
  if (files.profile) {
    const doc = parseTabDocument(files.profile);
    const st = doc.records.find((r) => r.tag === SERVICE_TYPE.tag);
    const cst = doc.records.find((r) => r.tag === CUSTOM_SERVICE_TYPE.tag);
    if (st) {
      services = [];
      for (let i = 1; i <= 37; i++) services.push(on(field(st, SERVICE_TYPE, `st${i}`)) ? "1" : "0");
      for (let i = 0; i < 10; i++) services.push(on(cst?.fields[i] ?? "") ? "1" : "0");
    }
  }
  // Custom searches: the profile's ten LimitSearch records, as the menu shows their values.
  let customSearches;
  if (files.profile) {
    const records = parseTabDocument(files.profile).records.filter((r) => r.tag === "LimitSearch");
    // columns: SrchId, Name, Lower, Upper, Modulation, Step, Delay, Attenuator, BankStatus, Avoid, 4 reserved, HoldTime, AnalogAgc, DigitalAgc, P25WaitingTime, ...
    const mhz = (hz) => (/^\d+$/.test(hz ?? "") ? (Number(hz) / 1e6).toFixed(6) : undefined);
    const delay = (d) => (d === "-10" ? "-10 sec" : d === "-5" ? "- 5 sec" : /^\d+$/.test(d ?? "") ? `${d} sec` : undefined);
    if (records.length)
      customSearches = records.map((r) => {
        const f = r.fields;
        const c = { name: f[1] || "Custom" };
        const set = (k, v) => v !== undefined && v !== "" && (c[k] = v);
        set("lower", mhz(f[2]));
        set("upper", mhz(f[3]));
        set("modulation", f[4] === "AUTO" ? "Auto" : f[4]);
        set("step", f[5] === "Auto" ? "Auto" : undefined);
        set("delay", delay(f[6]));
        set("attenuator", f[7]);
        set("holdTime", f[14]);
        set("digitalWait", /^\d+$/.test(f[17] ?? "") ? `${f[17]} ms` : undefined);
        return c;
      });
  }
  const scenario = {
    version: 1,
    origin: scrub ? "synthetic" : "recorded",
    model: "SDS100",
    firmware: options.firmware ?? "Version 1.23.15",
    lists,
    ...(customSearches ? { customSearches } : {}),
    settings: { volume: 5, squelch: 5, ...(services ? { services } : {}) },
  };
  return { scenario, systemTypes: Object.fromEntries(seenTypes), listsSkipped: flist.entries.length - lists.length };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const arg = (n) => {
    const i = process.argv.indexOf(n);
    return i >= 0 ? process.argv[i + 1] : undefined;
  };
  const dir = arg("--card");
  const out = arg("--out");
  if (!dir || !out) {
    console.error("usage: scenario-from-card --card <folder> --out <scenario.json> [--scrub]");
    process.exit(2);
  }
  const files = readCardFolder(dir);
  if (!files.flist) {
    console.error(`${dir}: no f_list.cfg found`);
    process.exit(1);
  }
  const { scenario, systemTypes, listsSkipped } = scenarioFromFiles(files, { scrub: process.argv.includes("--scrub") });
  writeFileSync(out, JSON.stringify(scenario, null, 2) + "\n");
  const n = (f) => scenario.lists.reduce((a, l) => a + f(l), 0);
  console.log(`${out}: ${scenario.lists.length} lists (${listsSkipped} without a file), ${n((l) => l.systems.length)} systems, ${n((l) => l.systems.reduce((a, s) => a + (s.sites?.length ?? 0), 0))} sites, ${n((l) => l.systems.reduce((a, s) => a + s.departments.length, 0))} departments, ${n((l) => l.systems.reduce((a, s) => a + s.departments.reduce((b, d) => b + d.channels.length, 0), 0))} channels; services ${scenario.settings.services ? "from the profile" : "default"}`);
  console.log(`system types in the files: ${JSON.stringify(systemTypes)}`);
}
