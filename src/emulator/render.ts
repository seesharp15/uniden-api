/**
 * Byte-exact rendering of what the SDS100 sends: the STS screen dump (17 lines while scanning,
 * three of them large; 10 large lines in a menu; a popup form), the GSI ScannerInfo document
 * with the radio's element and attribute order and whitespace, the MSI menu document with its
 * quirks (a space before the root's `>`, two spaces before each item's `/>`, 20 items per page),
 * and the GLT lists. Shapes come from captures of a real SDS100 on firmware 1.23.15.
 */

export const LARGE = 24;
export const SMALL = 30;
export const XML_HEAD = '<?xml version="1.0" encoding="utf-8"?>';
/** The nine STS tail fields as the owner's radio sends them while scanning. */
export const STS_TAIL = ["0", "1", "0", "0", "", "", "0", "OFF", "3"];

export const fit = (text: string, width: number): string => text.padEnd(width).slice(0, width);
export const esc = (text: string): string => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/'/g, "&apos;");

export interface Line {
  text: string;
  style?: string;
  large?: boolean;
}

/** `STS,<form>,<text>,<style>,...,<tail>` from lines; commas inside text become tabs as the radio does. */
export function renderSts(lines: Line[], tail: readonly string[] = STS_TAIL): string {
  const form = lines.map((l) => (l.large ? "1" : "0")).join("");
  const fields = lines.flatMap((l) => {
    const w = l.large ? LARGE : SMALL;
    return [fit(l.text, w).replaceAll(",", "\t"), fit(l.style ?? "", w)];
  });
  return ["STS", form, ...fields, ...tail].join(",");
}

/** The clock as the top line shows it: `Oct.3 14:05`, right of column 14. */
export function clockText(date: Date): string {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const time = `${date.getHours()}:${String(date.getMinutes()).padStart(2, "0")}`;
  return `${months[date.getMonth()] ?? "Jan"}.${date.getDate()} ${time.padStart(5)}`;
}

export interface ScanScreen {
  clock: Date;
  /** The F0 row's ten quick-key cells, `-` for unassigned, the digit for assigned, `*` for off. */
  fqk: string;
  sqk: string;
  dqk: string;
  volume: number;
  squelch: number;
  tag: string;
  system: string;
  list: string;
  department: string;
  site: string;
  /** The large status line: `ID Scanning...`, `Scanning...`, the channel name while receiving. */
  status: string;
  nac?: string | undefined;
  frequency: string;
  systemType: string;
  rssi: string;
  noise: string;
  /** The signal meter's two glyphs after the clock (0xA8 0xA9 ... 0xAE 0xAF); empty when nothing is received. */
  meter: string;
  /** Icons at the end of the F0 row (0x1a 0x1b on the owner's radio: the battery and USB glyphs). */
  icons: string;
  knob?: { kind: "volume" | "squelch"; level: number; battery: string } | undefined;
  softKeys?: [string, string, string] | undefined;
  /** Func lit: the F glyph (0x02 0x03) opens the top row, as the owner's radio draws it. */
  func?: boolean | undefined;
  /** Each held level's row is highlighted (its style row all `*`), as the owner's radio draws a hold. */
  highlight?: readonly ("system" | "department" | "site" | "channel")[] | undefined;
  /** During a call: the talkgroup row (`TGID:191h`) and the service type row (`Law Dispatch`). */
  call?: { tgid?: string | undefined; service?: string | undefined } | undefined;
}

/** The Close Call soft-key label the radio draws while Func is lit: nine glyphs, one per column. */
const FUNC_CLOSE_CALL = "\xd0\xd1\xd2\xd3\xd4\xd5\xd6\xd7\xd8";

/** The detail screen while scanning, 17 lines, lines 5, 7 and 9 large (the system, department and status). */
export function scanLines(s: ScanScreen): Line[] {
  const two = (n: number) => String(n).padStart(2);
  const lines: Line[] = [
    // the signal meter follows the clock as two glyphs (0xA8/0xA9 weakest ... 0xAE/0xAF strongest), as the radio draws it
    { text: `${s.func ? "\x02\x03" : "  "}            ${clockText(s.clock)}${s.meter ? ` ${s.meter}` : ""}`.padEnd(SMALL) },
    { text: `F0:${s.fqk}               ${s.icons}` },
    { text: `S0:${s.sqk}   VOL:${two(s.volume)} SQL:${two(s.squelch)} ` },
    { text: `D0:${s.dqk}   Tag:${s.tag} ` },
    { text: s.system, large: true },
    { text: s.list },
    { text: s.department, large: true },
    { text: s.site },
    { text: s.status, large: true },
    { text: s.call?.tgid ? `TGID:${s.call.tgid}`.padEnd(SMALL) : "" },
    { text: s.call ? (s.call.service ?? "").padEnd(SMALL) : s.nac ? `                P25 NAC:${s.nac}h  ` : "" },
    { text: `Sys ID: ---      ${s.frequency}MHz` },
    { text: "RFSS ID: ---    Site ID: ---  " },
    { text: `WACN: ---       NOISE:${s.noise}   ` },
    { text: `${fit(s.systemType, 16)}RSSI: ${s.rssi}` },
    { text: "" },
    // With Func lit the soft keys are Close Call (its own nine glyphs, 0xD0-0xD8), Site and Mod (the owner's radio)
    { text: s.func ? `${FUNC_CLOSE_CALL}    SITE       MOD   ` : ` ${(s.softKeys ?? ["SYSTEM", "DEPT", "CHANNEL"]).map((k, i) => fit(k, i === 0 ? 9 : 10)).join(" ")}`, style: "********* ********** *********" },
  ];
  const held = { system: 4, department: 6, site: 7, channel: 8 } as const;
  for (const level of s.highlight ?? []) {
    const row = lines[held[level]];
    if (row) row.style = "*".repeat(row.large ? LARGE : SMALL);
  }
  if (s.knob) {
    const filled = Math.min(s.knob.level, 15);
    const empty = 15 - filled;
    lines[15] = { text: `${(s.knob.kind === "volume" ? "VOLUME LEVEL" : "SQUELCH LEVEL").padEnd(15)}${String(s.knob.level).padEnd(5)}${s.knob.battery}` };
    lines[16] = { text: "\x01".repeat(filled) + (empty ? "\x18".repeat(empty - 1) + "\x19" : ""), style: "" };
  }
  return lines;
}

/** A menu level: the title underlined, then up to 9 entries, the cursor row starred; all large. */
export function menuLines(title: string, entries: string[], cursor: number): Line[] {
  const lines: Line[] = [{ text: title, style: "_".repeat(LARGE), large: true }];
  const visible = Math.max(0, Math.min(cursor - 8, entries.length - 9));
  for (let i = 0; i < 9; i++) {
    const at = visible + i;
    lines.push({ text: entries[at] ?? "", style: at === cursor && entries[at] !== undefined ? "*".repeat(LARGE) : "", large: true });
  }
  return lines;
}

/** A number entry: the title, the value with the cursor under its first or last column, the unit. */
export function inputLines(title: string, value: string, cursorAt: number, added: string): Line[] {
  return [
    { text: title, style: "_".repeat(LARGE), large: true },
    { text: value, style: " ".repeat(cursorAt) + "*", large: true },
    { text: added, large: true },
    ...Array.from({ length: 7 }, () => ({ text: "", large: true })),
  ];
}

/** The two-line popup over scanning (`Site Hold On`, `Close Call` / `CC DND`), 12 lines, form 001111111100. */
export function popupLines(first: string, second: string): Line[] {
  const l = (text = "", large = true): Line => ({ text, large });
  return [l("", false), l("", false), l(), l(), l(first), l(second), l(), l(), l(), l(), l("", false), l("", false)];
}

// GSI --------------------------------------------------------------------------------------------

export interface GsiContext {
  mode: string;
  screen: string;
  list?: { name: string; index: number; qKey: string; nTag: string; dbCounter: number } | undefined;
  system?: { name: string; index: number; type: string; qKey: string; nTag: string; hold: boolean; avoid: string } | undefined;
  department?: { name?: string | undefined; index: number; qKey: string; hold: boolean; avoid: string } | undefined;
  tgid?: { index: number; tgid: string; name?: string | undefined; hold: boolean; nTag: string } | undefined;
  conv?: { name: string; index: number; freq: string; mod: string; hold: boolean; nTag: string; avoid: string } | undefined;
  site?: { name: string; index: number; qKey: string; hold: boolean; mod: string } | undefined;
  siteFrequency?: { freq: string; nac: string; search: boolean } | undefined;
  /** ViewDescription's InfoArea1: `SITE HOLD` on the owner's radio during a site hold. */
  infoArea1?: string | undefined;
  dualWatch: { pri: string; cc: string; wx: string };
  property: { F: string; VOL: number; SQL: number; Sig: number; Att: string; Rec: string; KeyLock: string; P25Status: string; Mute: string; Backlight: number; A_Led: string; Dir: string; Rssi: string };
  overwrite?: string | undefined;
  popup?: string[] | undefined;
  menuIndex?: number | undefined;
}

const attrs = (pairs: [string, string | number | undefined][]) => pairs.filter(([, v]) => v !== undefined).map(([k, v]) => `${k}="${esc(String(v))}"`).join(" ");
const UNNAMED = 4294967295;

/** The ScannerInfo document as the SDS100 formats it: CR line ends, two-space indent, ` />`. */
export function renderGsi(c: GsiContext): string {
  const out: string[] = [`<ScannerInfo Mode="${esc(c.mode)}" V_Screen="${esc(c.screen)}">`];
  if (c.mode === "Menu tree") {
    out.push(`  <MenuSummary index="${c.menuIndex ?? 0}" />`, "  <ViewDescription>", "  </ViewDescription>", "</ScannerInfo>");
    return out.join("\r");
  }
  if (c.list) out.push(`  <MonitorList ${attrs([["Name", c.list.name], ["Index", c.list.index], ["ListType", "FL"], ["Q_Key", c.list.qKey], ["N_Tag", c.list.nTag], ["DB_Counter", c.list.dbCounter]])} />`);
  if (c.system) out.push(`  <System ${attrs([["Name", c.system.name], ["Index", c.system.index], ["Avoid", c.system.avoid], ["SystemType", c.system.type], ["Q_Key", c.system.qKey], ["N_Tag", c.system.nTag], ["Hold", c.system.hold ? "On" : "Off"]])} />`);
  if (c.department) out.push(`  <Department ${attrs([["Name", c.department.index === UNNAMED ? undefined : c.department.name], ["Index", c.department.index], ["Avoid", c.department.avoid], ["Q_Key", c.department.qKey], ["Hold", c.department.hold ? "On" : "Off"]])} />`);
  if (c.tgid) {
    out.push(`  <TGID ${attrs([["Name", c.tgid.name], ["Index", c.tgid.index], ["Avoid", "Off"], ["TGID", c.tgid.tgid], ["SetSlot", "Slot Any"], ["RecSlot", "Slot None"], ["N_Tag", c.tgid.nTag], ["Hold", c.tgid.hold ? "On" : "Off"], ["P_Ch", "Off"], ["LVL", 0]])} />`);
    out.push("  <UnitID />");
  }
  if (c.conv) out.push(`  <ConvFrequency ${attrs([["Name", c.conv.name], ["Index", c.conv.index], ["Avoid", c.conv.avoid], ["Freq", c.conv.freq], ["Mod", c.conv.mod], ["N_Tag", c.conv.nTag], ["Hold", c.conv.hold ? "On" : "Off"], ["SAS", "All"], ["SAD", "None"], ["RecSlot", "Slot None"], ["LVL", 0], ["IFX", "Off"], ["P_Ch", "Off"]])} />`);
  if (c.site) out.push(`  <Site ${attrs([["Name", c.site.name], ["Index", c.site.index], ["Avoid", "Off"], ["Q_Key", c.site.qKey], ["Hold", c.site.hold ? "On" : "Off"], ["Mod", c.site.mod]])} />`);
  if (c.siteFrequency) {
    const nac = `NAC ${c.siteFrequency.nac}h`;
    out.push(`  <SiteFrequency ${attrs([["Freq", ` ${c.siteFrequency.freq}MHz`], ["IFX", "Off"], ["SAS", c.siteFrequency.search ? "NAC Search" : nac], ["SAD", c.siteFrequency.search ? nac : "None"]])} />`);
  }
  out.push(`  <DualWatch PRI="${c.dualWatch.pri}" CC="${c.dualWatch.cc}" WX="${c.dualWatch.wx}" />`);
  const p = c.property;
  out.push(`  <Property F="${p.F}" VOL="${p.VOL}" SQL="${p.SQL}" Sig="${p.Sig}" Att="${p.Att}" Rec="${p.Rec}" KeyLock="${p.KeyLock}" P25Status="${p.P25Status}" Mute="${p.Mute}" Backlight="${p.Backlight}" A_Led="${p.A_Led}" Dir="${p.Dir}" Rssi="${p.Rssi}" />`);
  out.push("  <ViewDescription>");
  if (c.infoArea1) out.push(`    <InfoArea1 Text="${esc(c.infoArea1)}" />`);
  if (c.overwrite) out.push(`    <OverWrite Text="${esc(c.overwrite)}" />`);
  if (c.popup) out.push(`    <PopupScreen Text="${c.popup.map(esc).join("&#xD;")}">    </PopupScreen>`);
  out.push("  </ViewDescription>", "</ScannerInfo>");
  return out.join("\r");
}

/** `GSI,<XML>,\r<?xml ...?>\r<document>` as the radio frames an XML reply. */
export const xmlReply = (command: string, document: string): string => `${command},<XML>,\r${XML_HEAD}\r${document}`;

// MSI --------------------------------------------------------------------------------------------

export interface MsiItem {
  name: string;
  index: number;
  value?: string | undefined;
}

export const MSI_PAGE = 20;
/** The root Index the radio prints: a firmware pointer, not a menu id. */
export const MSI_ROOT_INDEX = 4293037708;

/** The most a single MSI reply carries, in bytes: Select Favorites' pages were 1256, 1257 and 871 (SDS100-BEHAVIOR.md 4.3). */
export const MSI_PAGE_BYTES = 1257;

/**
 * A TypeSelect level as the radio pages it: items fill a reply until the next would pass
 * MSI_PAGE_BYTES; each MSI read returns the next page and the last wraps to the first.
 */
export function renderMsiPages(name: string, value: string, selected: number, items: MsiItem[]): string[] {
  const head = `<MSI Name="${esc(name)}" Index="${MSI_ROOT_INDEX}" MenuType="TypeSelect" Value="${esc(value)}" Selected="${selected}" >`;
  const lines = items.map((it) => `  <MenuItem Name="${esc(it.name)}" Index="${it.index}"${it.value === undefined ? "  />" : ` Value="${esc(it.value)}" />`}`);
  const envelope = xmlReply("MSI", [head, '  <Footer No="1" EOT="1"/>', "</MSI>"].join("\r")).length;
  const pages: string[][] = [[]];
  let size = envelope;
  for (const line of lines) {
    const current = pages[pages.length - 1] ?? [];
    if (current.length && size + line.length + 1 > MSI_PAGE_BYTES) {
      pages.push([line]);
      size = envelope + line.length + 1;
    } else {
      current.push(line);
      size += line.length + 1;
    }
  }
  return pages.map((page, n) => [head, ...page, `  <Footer No="${n + 1}" EOT="${n === pages.length - 1 ? 1 : 0}"/>`, "</MSI>"].join("\r"));
}

/** Kept for callers that page by count. */
export function renderMsiSelect(name: string, value: string, selected: number, items: MsiItem[], page: number): string {
  const pages = renderMsiPages(name, value, selected, items);
  return pages[Math.min(page, pages.length - 1)] ?? pages[0] ?? "";
}

/**
 * MSI on a prompt (Confirm?, Confirm Delete?): no Name, no items, only the footer (measured: the
 * radio's reply carries no Name; the exact bytes have not been captured).
 */
export const MSI_PROMPT = '<MSI >\r  <Footer No="1" EOT="1"/>\r</MSI>';

export function renderMsiInput(name: string, value: string, maxLength: number, enableKeys: string, added?: string): string {
  return [
    `<MSI Name="${esc(name)}" Index="${MSI_ROOT_INDEX + 32760}" MenuType="TypeInput" Value="${esc(value)}" >`,
    `  <MenuInput MaxLength="${maxLength}" EnableKeys="${esc(enableKeys)}"${added ? ` AddedInformation="${esc(added)}"` : ""} />`,
    '  <Footer No="1" EOT="1"/>',
    "</MSI>",
  ].join("\r");
}

/** The TypeError document, which the radio sends without CR separators between its elements. */
export const MSI_TYPE_ERROR = `<MSI MenuType="TypeError" >  <MenuErrorMsg Text="The scanner is in state that you can&apos;t remote control.&#xD;Please goto scan mode to remote control." ScanButton="1"  />  <Footer No="1" EOT="1"/></MSI>`;

// GLT --------------------------------------------------------------------------------------------

export const GLT_PAGE = 20;

/** One GLT page: rows with no indentation, a Footer, CR separators. */
export function renderGlt(rows: string[], page: number): string {
  const start = page * GLT_PAGE;
  const shown = rows.slice(start, start + GLT_PAGE);
  const last = start + GLT_PAGE >= rows.length;
  return ["<GLT>", ...shown, `<Footer No="${page + 1}" EOT="${last ? 1 : 0}"/>`, "</GLT>"].join("\r");
}
