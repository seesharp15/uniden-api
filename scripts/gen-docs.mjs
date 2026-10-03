#!/usr/bin/env node
// Renders the command specification pages from src/data/commands.json:
//   docs/commands/index.md      the one-page specification: every command, every source, every model
//   docs/commands/<NAME>.md     one page per command
// The data is the only input; nothing here is written by hand. Run after build_data.

// With --check, nothing is written: the script fails if the committed pages differ from what it
// would render, so the pages can never drift from the data.

import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const check = process.argv.includes("--check");
const root = new URL("..", import.meta.url).pathname;
const file = JSON.parse(readFileSync(join(root, "src/data/commands.json"), "utf8"));
const out = join(root, "docs/commands");
mkdirSync(out, { recursive: true });
if (!check) for (const f of readdirSync(out)) if (f.endsWith(".md")) rmSync(join(out, f));

const MODELS = ["SDS100", "SDS150", "SDS200", "BCD436HP", "BCD536HP", "HP-1", "HP-2"];
const MARK = { measured: "●", documented: "◐", reported: "◔", inferred: "?", conflicting: "≠", absent: "×", unknown: "·" };
const DOCS = ["RC2", "RC200", "RC001", "X36", "PLAN017", "HP1", "BCD396T"];
const esc = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
const code = (s) => "`" + String(s).replace(/`/g, "'") + "`";
const pageName = (c) => (c.protocol === "subcpu" ? "subcpu-" + [...Buffer.from(c.name, "latin1")].map((b) => b.toString(16).padStart(2, "0")).join("") : c.name === c.name.toUpperCase() ? c.name : c.name + ".lc");
const link = (c) => `[${code(c.name)}](./${pageName(c)}.md)`;

function cite(s) {
  if (!s) return "";
  const where = s.page != null ? ` p.${s.page}` : s.pages ? ` pp.${s.pages}` : s.path ? ` ${s.path}` : s.file ? ` ${s.file}` : s.date ? ` ${s.date}${s.firmware ? " fw " + s.firmware : ""}` : "";
  return `${s.ref}${where}${s.note ? ` (${s.note})` : ""}`;
}

function fieldRow(f) {
  let shape = f.type;
  if (f.range) shape += Array.isArray(f.range) ? ` ${f.range[0]}–${f.range[1]}` : " " + Object.entries(f.range.byModel).map(([m, r]) => `${m} ${r[0]}–${r[1]}`).join(", ");
  if (f.values) shape += Array.isArray(f.values) ? ` {${f.values.join(", ")}}` : ` → ${f.values.ref}`;
  if (f.length) shape += ` ×${f.length}`;
  return `| ${code(f.name)} | ${esc(shape)} | ${f.required === false ? "optional" : "required"} | ${esc(f.description ?? f.note ?? "")} |`;
}

function commandPage(c) {
  const L = [];
  L.push(`# ${code(c.name)} — ${esc(c.title)}`, "");
  L.push(`${esc(c.summary)}`, "");
  L.push(`| | |`, `|---|---|`);
  L.push(`| Protocol | ${c.protocol} |`, `| Status | ${c.status}${c.reviewed ? "" : " (seed record, not yet reviewed)"} |`, `| Confidence | ${c.confidence} |`);
  if (c.documentedIn) L.push(`| Documented in | ${Object.entries(c.documentedIn).map(([k, v]) => `${k} ${v}`).join(", ")} |`);
  L.push(`| Effect (worst form) | ${worst(c)} |`);
  if (c.hazard) L.push(`| Hazard | ${c.hazard} |`);
  if (c.denylist) L.push(`| Deny list | yes: the library refuses it unless the caller opts in |`);
  if (c.paged) L.push(`| Paged reply | yes (Footer EOT) |`);
  if (c.noReply) L.push(`| Reply | none expected |`);
  if (c.replyClasses?.length) L.push(`| Reply classes seen | ${c.replyClasses.map(code).join(", ")} |`);
  L.push("");
  L.push("## Models", "", "| Model | Availability | Firmware | Note |", "|---|---|---|---|");
  for (const m of MODELS) {
    const a = c.models[m];
    if (!a) continue;
    L.push(`| ${m} | ${MARK[a.status] ?? ""} ${a.status} | ${esc(a.firmware ?? "")} | ${esc(a.note ?? "")} |`);
  }
  L.push("");
  L.push("## Forms", "");
  for (const f of c.forms) {
    L.push(`### ${code(f.request)} (${f.id})`, "");
    L.push(`Effect: **${f.effect}**${f.requires?.length ? `. Requires: ${f.requires.join(", ")}` : ""}`, "");
    if (f.fields?.length) {
      L.push("| Field | Shape | | Meaning |", "|---|---|---|---|");
      for (const fld of f.fields) L.push(fieldRow(fld));
      L.push("");
    }
    const replies = Array.isArray(f.reply) ? f.reply : f.reply ? [f.reply] : [];
    for (const r of replies) {
      L.push(`Reply: ${code(r.pattern)}${r.xml ? ` (XML document ${r.xml})` : ""}${r.binary ? ` (binary, ${r.binary.bytes} bytes)` : ""}${r.description ? `. ${esc(r.description)}` : ""}`, "");
      if (r.fields?.length) {
        L.push("| Field | Shape | | Meaning |", "|---|---|---|---|");
        for (const fld of r.fields) L.push(fieldRow(fld));
        L.push("");
      }
    }
    for (const n of f.notes ?? []) L.push(`- ${esc(n)}`);
    if (f.notes?.length) L.push("");
  }
  if (c.history?.length) {
    L.push("## History", "");
    for (const h of c.history) L.push(`- **${esc(h.version)}**: ${esc(h.change)}`);
    L.push("");
  }
  if (c.timing && (c.timing.roundTripMs || c.timing.notes?.length)) {
    L.push("## Timing", "");
    if (c.timing.roundTripMs) L.push(`- Round trip: median ${c.timing.roundTripMs.median ?? "?"} ms${c.timing.roundTripMs.max != null ? `, max ${c.timing.roundTripMs.max} ms` : ""}`);
    for (const n of c.timing.notes ?? []) L.push(`- ${esc(n)}`);
    L.push("");
  }
  if (c.measured?.length) {
    L.push("## Measured", "", "| Date | Model / firmware | Sent | Received | Note |", "|---|---|---|---|---|");
    for (const m of c.measured) L.push(`| ${m.date} | ${m.model} ${m.firmware} | ${code(m.sent)} | ${code(m.received)} | ${esc(m.note ?? "")} (${cite(m.source)}) |`);
    L.push("");
  }
  if (c.reported?.length) {
    L.push("## Reported", "", "Seen by someone else on their hardware, or in notes this project does not treat as a source of truth; not repeated here yet.", "", "| Date | Model / firmware | Sent | Received | Note |", "|---|---|---|---|---|");
    for (const m of c.reported) L.push(`| ${m.date} | ${m.model} ${m.firmware} | ${code(m.sent)} | ${code(m.received)} | ${esc(m.note ?? "")} (${cite(m.source)}) |`);
    L.push("");
  }
  if (c.errata?.length) {
    L.push("## Errata", "");
    for (const e of c.errata) L.push(`- ${esc(e)}`);
    L.push("");
  }
  if (c.notes?.length) {
    L.push("## Notes", "");
    for (const n of c.notes) L.push(`- ${esc(n)}`);
    L.push("");
  }
  L.push("## Sources", "");
  for (const s of c.sources) L.push(`- ${esc(cite(s))}`);
  L.push("");
  return L.join("\n");
}

function worst(c) {
  const order = ["read-only", "reversible", "setting", "destructive", "hazardous"];
  return order[Math.max(0, ...c.forms.map((f) => order.indexOf(f.effect)))];
}

function indexPage(cs) {
  const L = [];
  L.push("# Command specification", "");
  L.push(`Every serial command any source knows for the Uniden HomePatrol family, generated from the data package on ${file.generated}. ${cs.length} commands. Marks: ● measured on hardware, ◐ documented by Uniden, ◔ reported by a third party, ? inferred, ≠ sources conflict, × absent, · unknown.`, "");
  const groups = [
    ["Remote command protocol, documented", (c) => c.protocol === "remote" && c.status === "documented"],
    ["Remote command protocol, undocumented and preliminary", (c) => c.protocol === "remote" && c.status !== "documented"],
    ["HomePatrol tab-separated layer", (c) => c.protocol === "hp-tab"],
    ["SDS100 sub-CPU console", (c) => c.protocol === "subcpu"],
    ["BCD396T legacy protocol (lineage only)", (c) => c.protocol === "bcd396t"],
  ];
  for (const [title, pick] of groups) {
    const rows = cs.filter(pick);
    if (!rows.length) continue;
    L.push(`## ${title}`, "", `| Command | Meaning | Effect | ${MODELS.join(" | ")} | ${DOCS.join(" | ")} | Confidence |`, `|---|---|---|${MODELS.map(() => "---").join("|")}|${DOCS.map(() => "---").join("|")}|---|`);
    for (const c of rows) {
      const models = MODELS.map((m) => MARK[c.models[m]?.status ?? "unknown"] ?? "·").join(" | ");
      const docs = DOCS.map((d) => (c.documentedIn?.[d] ? c.documentedIn[d] : "")).join(" | ");
      L.push(`| ${link(c)} | ${esc(c.title)} | ${worst(c)}${c.denylist ? " ⛔" : ""} | ${models} | ${docs} | ${c.confidence}${c.reviewed ? "" : " (seed)"} |`);
    }
    L.push("");
  }
  return L.join("\n");
}

const cs = file.commands;
const pages = new Map(cs.map((c) => [pageName(c) + ".md", commandPage(c)]));
pages.set("index.md", indexPage(cs));
if (check) {
  const stale = [];
  for (const [name, text] of pages) {
    const path = join(out, name);
    if (!existsSync(path) || readFileSync(path, "utf8") !== text) stale.push(name);
  }
  const extra = readdirSync(out).filter((f) => f.endsWith(".md") && !pages.has(f));
  if (stale.length || extra.length) {
    console.error(`gen-docs --check: docs/commands is out of date (${stale.length} stale, ${extra.length} extra). Run: node scripts/gen-docs.mjs`);
    for (const f of [...stale, ...extra].slice(0, 10)) console.error("  " + f);
    process.exit(1);
  }
  console.log(`gen-docs --check: ${pages.size} pages match the data`);
} else {
  for (const [name, text] of pages) writeFileSync(join(out, name), text);
  console.log(`gen-docs: ${cs.length} command pages in docs/commands/`);
}
