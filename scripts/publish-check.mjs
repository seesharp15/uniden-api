#!/usr/bin/env node
// Refuses to let anything that must never be published into a release.
//
// This is the generic half of the check: patterns any copy of the repo can test for.
// The owner's own deny list (serial number, list names, owner info, read at run time
// from private files) lives in the private research workshop and runs there against
// this tree before every tag. Both must pass.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const skipDirs = new Set(["node_modules", ".git", "dist", "coverage", ".vitest", ".venv", "__pycache__", ".pytest_cache", ".temp", "cache", "local"]);
const forbiddenExtensions = new Set([".pdf", ".hpd", ".hpe", ".avd", ".cs", ".pdb", ".7z", ".bundle", ".xlsx", ".xlsm"]);
const forbiddenNames = new Set(["scanner.inf", "profile.cfg", "f_list.cfg", "discvery.cfg", "app_data.cfg", "hpdb.cfg"]);
const textExtensions = new Set([".ts", ".js", ".mjs", ".cjs", ".json", ".md", ".txt", ".yml", ".yaml", ".html", ".css"]);

/** Patterns whose presence in a text file fails the check. Each has a reason. */
const forbiddenPatterns = [
  // A Uniden electronic serial number is 14 digits, followed by a 3-digit suffix the radio shows as part of it.
  // A timestamp the radio writes (yyyyMMddHHmmss, as in a recording's ICRD or AUF's `before`) is 14 digits too.
  { re: /\b\d{14}\b/, reason: "a 14-digit number that may be a scanner serial number (ESN)",
    test: (m) => !/^20\d\d(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])([01]\d|2[0-3])[0-5]\d[0-5]\d$/.test(m[0]) },
  // Uniden's FTP host and credentials appear in decompiled vendor software.
  { re: /ftp\.uniden|uniden.*ftp.*(user|pass)/i, reason: "a vendor FTP reference" },
  // Decompilation artefacts: the decompiler's banner and C# namespaces of the vendor's software.
  { re: /JetBrains decompiler|namespace Uniden|BCDx36HP_Sentinel/i, reason: "an artefact of decompiled vendor software" },
  // Decimal coordinates that look like a real position: a latitude and a longitude with 4+ decimal
  // places, within range. Frequencies in MHz (154.4150) fall outside the latitude range.
  { re: /(?<![\d.])(-?\d{1,2}\.\d{4,})\s*,\s*(-?\d{1,3}\.\d{4,})(?![\d.])/, reason: "a coordinate pair; fixtures use coarse synthetic coordinates",
    test: (m) => Math.abs(Number(m[1])) <= 90 && Math.abs(Number(m[2])) <= 180 && !(Math.abs(Number(m[1])) < 1 && Math.abs(Number(m[2])) < 1) },
  // SAME/FIPS county codes in a weather list line.
  { re: /WxSameList\t\d{6}/, reason: "a SAME county code from an owner's profile" },
];

const failures = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const rel = relative(root, path);
    // a link that leads nowhere (a browser profile's lock, say) has nothing to check
    let st;
    try {
      st = statSync(path);
    } catch {
      continue;
    }
    if (st.isDirectory()) {
      if (!skipDirs.has(name)) walk(path);
      continue;
    }
    const ext = extname(name).toLowerCase();
    if (forbiddenExtensions.has(ext)) failures.push(`${rel}: forbidden file type ${ext}`);
    if (forbiddenNames.has(name)) failures.push(`${rel}: a scanner card file; fixtures must be synthetic and named otherwise`);
    if (!textExtensions.has(ext)) continue;
    const text = readFileSync(path, "latin1");
    if (rel === "scripts/publish-check.mjs") continue;
    for (const { re, reason, test } of forbiddenPatterns) {
      const m = re.exec(text);
      if (m && (!test || test(m))) {
        const line = text.slice(0, m.index).split("\n").length;
        failures.push(`${rel}:${line}: ${reason}`);
      }
    }
  }
}

walk(root);

if (failures.length) {
  console.error("publish-check: refused\n" + failures.map((f) => "  " + f).join("\n"));
  process.exit(1);
}
console.log("publish-check: clean");
