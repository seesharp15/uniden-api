/**
 * Talkgroup ids as the files write them, which depends on the system type (FS2 p.7-8):
 *
 * | System | Normal | Partial | I-Call |
 * |---|---|---|---|
 * | Motorola Type I | `BFF-SS`, `BFFF-S`, or `NNNNN` with size code 0; not checked | `B-`, `BFF-`, `BFFF-` | `iNNNNN` |
 * | Motorola Type II | 1-65535 | none | i0-i65535 |
 * | P25 | 1-65535 | none | i0-i16777215 |
 * | DMR, MotoTRBO | 1-16777215 | none | i0-i16777215 |
 * | NXDN | 0-65535 | none | i0-i65535 |
 * | EDACS | `AA-FFS` (agency 00-15, fleet 00-15, subfleet 0-7); extended addressing 2048-65535 | `AA----`, `AA-FF-` | i0-i1048575 |
 * | LTR | `A-RR-NNN` (area 0-1, home repeater 01-20, id 000-254) | `A-RR----` | none |
 */
import type { SystemType } from "../formats/enums.js";

export interface Tgid {
  /** the decimal id; an EDACS AFS id packed as agency<<7 | fleet<<3 | subfleet, an LTR id as area*100000 + home*1000 + id */
  dec: number;
  /** 0 a full id; 1 any fleet (EDACS `AA----`) or any id (LTR `A-RR----`); 2 any subfleet (EDACS `AA-FF-`) */
  partial: 0 | 1 | 2;
  iCall: boolean;
  /** a Motorola Type I fleet-map id, kept as written: FS2 p.7 says the Type I form is not checked */
  typeI?: string;
}

/** How a TGID is shown, which differs from the file form for some system types. */
export interface TgidDisplayOptions {
  /** Motorola and P25 ids in hexadecimal (profile.cfg DisplayOption MotTgidFormat `HEX`, FS2 p.23) */
  hex?: boolean;
  /** EDACS ids in decimal rather than AFS (DisplayOption EdacTgidFormat `DEC`, FS2 p.23) */
  edacsDecimal?: boolean;
  /** NXDN ids in the IDAS form (Trunk TGID Format `IDAS`, FS2 p.12) */
  nxdnIdas?: boolean;
}

/* ------------------------------------------------------------------ the file form (FS2 p.7-8) */

/** Writes a TGID in the file form for the system type. */
export function formatTgidFile(tg: Tgid, systemType: SystemType): string {
  return formatTgid(tg, systemType, {});
}

/** Reads a TGID in the file form; null when it is not valid for the system type. */
export function parseTgidFile(text: string, systemType: SystemType): Tgid | null {
  return parseTgid(text, systemType, {});
}

/* ------------------------------------------------------------------ display forms */

const hexUp = (n: number): string => n.toString(16).toUpperCase();

/**
 * Formats a TGID under display options. With no options this is the file form.
 */
// UNVERIFIED: re-derive from FS2 p.23
// FS2 names the HEX, DEC and IDAS display settings but not how each renders. The forms here are:
// P25 hex `<hex>h`; Motorola Type II hex `<dec/16 in hex>h` (the low four bits are status bits);
// EDACS decimal `agency<<7 | fleet<<3 | subfleet`; NXDN IDAS `<dec/2048>-<dec%2048>`.
export function formatTgid(tg: Tgid, systemType: SystemType, opts: TgidDisplayOptions): string {
  switch (systemType) {
    case "P25Standard":
    case "P25X2_TDMA":
    case "P25OneFrequency":
    case "MotoTrbo":
      return withICall(tg, opts.hex ? hexUp(tg.dec) + "h" : String(tg.dec));
    case "DmrOneFrequency":
      return withICall(tg, String(tg.dec));
    case "Motorola":
      if (tg.typeI) return tg.typeI;
      if (opts.hex) return tg.iCall ? `i${hexUp(tg.dec)}h` : `${hexUp(Math.floor(tg.dec / 16))}h`;
      return withICall(tg, String(tg.dec));
    case "Nxdn":
      return withICall(tg, opts.nxdnIdas ? `${Math.floor(tg.dec / 2048)}-${tg.dec % 2048}` : String(tg.dec));
    case "NxdnOneFrequency":
      return withICall(tg, String(tg.dec));
    case "Edacs":
      return edacs(tg, !!opts.edacsDecimal);
    case "Ltr":
      return ltr(tg);
    case "Conventional":
      return String(tg.dec);
  }
}

const withICall = (tg: Tgid, s: string): string => (tg.iCall ? "i" + s : s);

function edacs(tg: Tgid, decimal: boolean): string {
  if (tg.iCall) return "i" + String(tg.dec);
  // FS2 p.8: extended addressing ids (2048-65535) are plain numbers
  if (tg.dec >= 2048) return String(tg.dec);
  const agency = (tg.dec >> 7) & 15;
  let fleet = (tg.dec >> 3) & 15;
  let sub = tg.dec & 7;
  if (!decimal) {
    const a = String(agency).padStart(2, "0");
    const f = String(fleet).padStart(2, "0");
    if (tg.partial === 1) return `${a}----`;
    if (tg.partial === 2) return `${a}-${f}-`;
    return `${a}-${f}${sub}`;
  }
  if (tg.partial === 1) {
    fleet = 0;
    sub = 0;
  } else if (tg.partial === 2) sub = 0;
  return String((agency << 7) + (fleet << 3) + sub);
}

function ltr(tg: Tgid): string {
  const area = Math.floor(tg.dec / 100000);
  const home = Math.floor((tg.dec - area * 100000) / 1000);
  const id = tg.dec % 1000;
  const h = String(home).padStart(2, "0");
  return tg.partial === 0 ? `${area}-${h}-${String(id).padStart(3, "0")}` : `${area}-${h}----`;
}

/** Parses a TGID typed in a display form; with no options, the file form. Empty text is not a TGID. */
export function parseTgid(text: string, systemType: SystemType, opts: TgidDisplayOptions): Tgid | null {
  const sz = text.trim();
  if (sz === "") return null;
  switch (systemType) {
    case "P25Standard":
    case "P25X2_TDMA":
    case "P25OneFrequency":
      return parseCommon(sz, !!opts.hex, 65535, 16777215);
    case "MotoTrbo":
      return parseCommon(sz, !!opts.hex, 16777215, 16777215);
    case "DmrOneFrequency":
      return parseCommon(sz, false, 16777215, 16777215);
    case "Motorola":
      return parseMotorola(sz, !!opts.hex);
    case "Nxdn":
    case "NxdnOneFrequency":
      return parseNxdn(sz, !!opts.nxdnIdas);
    case "Edacs":
      return parseEdacs(sz);
    case "Ltr":
      return parseLtr(sz);
    case "Conventional":
      return null;
  }
}

function parseNumber(sz: string, hex: boolean): number | null {
  if (hex) {
    const body = sz.replace(/h$/i, "");
    return /^[0-9A-Fa-f]+$/.test(body) ? parseInt(body, 16) : null;
  }
  return /^\d+$/.test(sz) ? Number(sz) : null;
}

const splitICall = (sz: string): [boolean, string] => (sz.startsWith("i") ? [true, sz.slice(1)] : [false, sz]);

function parseCommon(text: string, hex: boolean, maxNormal: number, maxICall: number): Tgid | null {
  const [iCall, sz] = splitICall(text);
  const n = parseNumber(sz, hex);
  if (n === null) return null;
  const ok = iCall ? n <= maxICall : n >= 1 && n <= maxNormal;
  return ok ? { dec: n, partial: 0, iCall } : null;
}

function parseMotorola(text: string, hex: boolean): Tgid | null {
  // FS2 p.7: a Type I id is kept as written ("TYPE I format is no check")
  if (text.includes("-")) return { dec: 0, partial: 0, iCall: false, typeI: text };
  const [iCall, sz] = splitICall(text);
  let n = parseNumber(sz, hex);
  if (n === null) return null;
  if (hex && !iCall) n *= 16;
  const ok = iCall ? n <= 65535 : n >= 1 && n <= 65535;
  return ok ? { dec: n, partial: 0, iCall } : null;
}

function parseNxdn(text: string, idas: boolean): Tgid | null {
  const [iCall, sz] = splitICall(text);
  if (idas && sz.includes("-")) {
    const [a = "", b = ""] = sz.split("-");
    if (!/^\d+$/.test(a) || !/^\d+$/.test(b)) return null;
    const area = Number(a);
    const id = Number(b);
    if (area > 31 || id > 2047) return null;
    return { dec: area * 2048 + id, partial: 0, iCall };
  }
  const n = parseNumber(sz, false);
  return n !== null && n <= 65535 ? { dec: n, partial: 0, iCall } : null;
}

function parseEdacs(sz: string): Tgid | null {
  if (sz.startsWith("i")) {
    const n = parseNumber(sz.slice(1), false);
    return n !== null && n <= 1048575 ? { dec: n, partial: 0, iCall: true } : null;
  }
  if (!sz.includes("-")) {
    const n = parseNumber(sz, false);
    return n !== null && n >= 1 && n <= 65535 ? { dec: n, partial: 0, iCall: false } : null;
  }
  const parts = sz.split("-");
  if (!/^\d{1,2}$/.test(parts[0] ?? "")) return null;
  const agency = Number(parts[0]);
  let fleet = 0;
  let sub = 0;
  let partial: 0 | 1 | 2;
  const second = parts[1] ?? "";
  if (parts.length === 2 && /^\d{3}$/.test(second)) {
    // AA-FFS
    fleet = Math.floor(Number(second) / 10);
    sub = Number(second) % 10;
    partial = 0;
  } else if (parts.length === 3 && /^\d{1,2}$/.test(second) && parts[2] === "") {
    // AA-FF-
    fleet = Number(second);
    partial = 2;
  } else if (parts.length === 5 && parts.slice(1).every((p) => p === "")) {
    // AA----
    partial = 1;
  } else return null;
  if (agency > 15 || fleet > 15 || sub > 7) return null;
  // FS2 p.8: 00-00-0 is not a valid id
  if (partial === 0 && agency === 0 && fleet === 0 && sub === 0) return null;
  return { dec: (agency << 7) + (fleet << 3) + sub, partial, iCall: false };
}

function parseLtr(sz: string): Tgid | null {
  const full = /^([01])-(\d{2})-(\d{3})$/.exec(sz);
  const partial = /^([01])-(\d{2})----$/.exec(sz);
  const m = full ?? partial;
  if (!m) return null;
  const area = Number(m[1]);
  const home = Number(m[2]);
  const id = full ? Number(m[3]) : 0;
  if (home < 1 || home > 20 || id > 254) return null;
  return { dec: area * 100000 + home * 1000 + id, partial: full ? 0 : 1, iCall: false };
}

/** A file-form TGID shown under display options; text that does not parse is returned unchanged. */
export function displayTgid(fileText: string, systemType: SystemType, opts: TgidDisplayOptions): string {
  const tg = parseTgidFile(fileText, systemType);
  return tg ? formatTgid(tg, systemType, opts) : fileText;
}
