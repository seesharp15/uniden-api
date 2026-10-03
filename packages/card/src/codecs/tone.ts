/**
 * Sub-audio strings (FS2 p.54-55): the C-Freq Audio Option, the T-Freq color code / RAN / area, the
 * site NAC, and the discovery folder names built from them.
 */

/** FS2 p.54: the 50 CTCSS tones in Hz. */
export const CTCSS_TONES: readonly string[] = [
  "67.0", "69.3", "71.9", "74.4", "77.0", "79.7", "82.5", "85.4", "88.5", "91.5", "94.8", "97.4", "100.0", "103.5", "107.2", "110.9",
  "114.8", "118.8", "123.0", "127.3", "131.8", "136.5", "141.3", "146.2", "151.4", "156.7", "159.8", "162.2", "165.5", "167.9", "171.3",
  "173.8", "177.3", "179.9", "183.5", "186.2", "189.9", "192.8", "196.6", "199.5", "203.5", "206.5", "210.7", "218.1", "225.7", "229.1",
  "233.6", "241.8", "250.3", "254.1",
];

/** FS2 p.54-55: the 112 DCS codes (FS2 prints 112 rows: eight more than the usual 104). */
export const DCS_CODES: readonly string[] = [
  "006", "007", "015", "017", "021", "023", "025", "026", "031", "032", "036", "043", "047", "050", "051", "053", "054", "065", "071",
  "072", "073", "074", "114", "115", "116", "122", "125", "131", "132", "134", "141", "143", "145", "152", "155", "156", "162", "165",
  "172", "174", "205", "212", "214", "223", "225", "226", "243", "244", "245", "246", "251", "252", "255", "261", "263", "265", "266",
  "271", "274", "306", "311", "315", "325", "331", "332", "343", "346", "351", "356", "364", "365", "371", "411", "412", "413", "423",
  "431", "432", "445", "446", "452", "454", "455", "462", "464", "465", "466", "503", "506", "516", "523", "526", "532", "546", "565",
  "606", "612", "624", "627", "631", "632", "654", "662", "664", "703", "712", "723", "731", "732", "734", "743", "754",
];

export type AudioOption =
  | { kind: "all" }
  | { kind: "ctcss"; tone: string; lockout?: boolean }
  | { kind: "dcs"; code: string; lockout?: boolean }
  | { kind: "toneSearch" }
  | { kind: "nac"; nac: string }
  | { kind: "nacSearch" }
  | { kind: "colorCode"; code: number }
  | { kind: "ran"; ran: number }
  | { kind: "area"; area: number }
  | { kind: "commonId"; id: number }
  | { kind: "raw"; text: string };

const LOCKOUT = ",L/O";

const inRange = (s: string, max: number, min = 0): number | null => {
  if (!/^\d{1,3}$/.test(s)) return null;
  const n = Number(s);
  return n >= min && n <= max ? n : null;
};

/**
 * Parses a C-Freq Audio Option (FS2 p.54). Empty means all audio. `,L/O` after a CTCSS or DCS value
 * marks tone lock-out. Text this package does not recognise is kept as `raw`.
 */
export function parseAudioOption(field: string): AudioOption {
  const f = field.trim();
  if (f === "") return { kind: "all" };
  const eq = f.indexOf("=");
  const key = eq < 0 ? f : f.slice(0, eq);
  const value = eq < 0 ? "" : f.slice(eq + 1);
  switch (key) {
    case "TONE": {
      if (value === "Srch") return { kind: "toneSearch" };
      const lockout = value.endsWith(LOCKOUT);
      const v = lockout ? value.slice(0, -LOCKOUT.length) : value;
      const extra = lockout ? { lockout: true } : {};
      if (/^C\d{2,3}\.\d$/.test(v)) return { kind: "ctcss", tone: v.slice(1), ...extra };
      if (/^D\d{3}$/.test(v)) return { kind: "dcs", code: v.slice(1), ...extra };
      break;
    }
    case "NAC":
      if (value === "Srch") return { kind: "nacSearch" };
      if (/^[0-9A-Fa-f]{1,3}$/.test(value)) return { kind: "nac", nac: value.toUpperCase() };
      break;
    case "ColorCode": {
      const n = inRange(value, 15);
      if (n !== null) return { kind: "colorCode", code: n };
      break;
    }
    case "RAN": {
      const n = inRange(value, 63);
      if (n !== null) return { kind: "ran", ran: n };
      break;
    }
    case "Area": {
      const n = inRange(value, 1);
      if (n !== null) return { kind: "area", area: n };
      break;
    }
    case "CommonId": {
      const n = inRange(value, 255, 1);
      if (n !== null) return { kind: "commonId", id: n };
      break;
    }
  }
  return { kind: "raw", text: f };
}

/** Writes an Audio Option field. A NAC is written in hex without leading zeros (FS2 p.54). */
export function formatAudioOption(a: AudioOption): string {
  switch (a.kind) {
    case "all":
      return "";
    case "ctcss":
      return `TONE=C${a.tone}${a.lockout ? LOCKOUT : ""}`;
    case "dcs":
      return `TONE=D${a.code}${a.lockout ? LOCKOUT : ""}`;
    case "toneSearch":
      return "TONE=Srch";
    case "nac":
      return `NAC=${a.nac.toUpperCase().replace(/^0+(?=.)/, "")}`;
    case "nacSearch":
      return "NAC=Srch";
    case "colorCode":
      return `ColorCode=${a.code}`;
    case "ran":
      return `RAN=${a.ran}`;
    case "area":
      return `Area=${a.area}`;
    case "commonId":
      return `CommonId=${a.id}`;
    case "raw":
      return a.text;
  }
}

/** A label for a user interface: "CTCSS 100.0 Hz", "DCS 023", "NAC 1F3", "All". */
export function audioOptionLabel(a: AudioOption): string {
  switch (a.kind) {
    case "all":
      return "All";
    case "ctcss":
      return `CTCSS ${a.tone} Hz${a.lockout ? " (lock-out)" : ""}`;
    case "dcs":
      return `DCS ${a.code}${a.lockout ? " (lock-out)" : ""}`;
    case "toneSearch":
      return "CTCSS/DCS Search";
    case "nac":
      return `NAC ${a.nac}`;
    case "nacSearch":
      return "NAC Search";
    case "colorCode":
      return `Color Code ${a.code}`;
    case "ran":
      return `RAN ${a.ran}`;
    case "area":
      return `Area ${a.area}`;
    case "commonId":
      return `Common ID ${a.id}`;
    case "raw":
      return a.text;
  }
}

/**
 * The discovery folder name token of an Audio Option (FS2 p.4, p.54): `C67.0`, `D023`, `N1F3`,
 * `ColorCode1`, `RAN1`, `Area0`, `CommonID1`; `None` for analog audio with no tone.
 */
export function audioOptionFolderName(a: AudioOption): string {
  switch (a.kind) {
    case "ctcss":
      return `C${a.tone}`;
    case "dcs":
      return `D${a.code}`;
    case "nac":
      return `N${a.nac}`;
    case "colorCode":
      return `ColorCode${a.code}`;
    case "ran":
      return `RAN${a.ran}`;
    case "area":
      return `Area${a.area}`;
    case "commonId":
      return `CommonID${a.id}`;
    case "all":
    case "toneSearch":
    case "nacSearch":
    case "raw":
      return "None";
  }
}

export function isAnalogAudioOption(a: AudioOption): boolean {
  return a.kind === "all" || a.kind === "ctcss" || a.kind === "dcs" || a.kind === "toneSearch";
}

/** The CTCSS tone for a value in Hz, or null when it is not one of the 50. */
export function normalizeCtcss(hz: number | string): string | null {
  const n = typeof hz === "string" ? Number(hz) : hz;
  if (!Number.isFinite(n)) return null;
  const fixed = n.toFixed(1);
  return CTCSS_TONES.includes(fixed) ? fixed : null;
}

/** The DCS code for a value (023, "23"), or null when it is not one of the 112. */
export function normalizeDcs(code: number | string): string | null {
  const s = String(code).padStart(3, "0");
  return DCS_CODES.includes(s) ? s : null;
}

/* ------------------------------------------------------------------ T-Freq and Site */

/** The T-Freq Color Code / RAN / Area field (FS2 p.17): `0`-`15` (DMR), `RAN=0`-`63`, `Area=0`-`1` (NXDN), `Srch`. */
export type SubCode =
  | { kind: "search" }
  | { kind: "colorCode"; code: number }
  | { kind: "ran"; ran: number }
  | { kind: "area"; area: number }
  | { kind: "raw"; text: string };

export function parseSubCode(field: string): SubCode {
  const f = field.trim();
  if (f === "Srch") return { kind: "search" };
  const cc = inRange(f, 15);
  if (cc !== null) return { kind: "colorCode", code: cc };
  if (f.startsWith("RAN=")) {
    const n = inRange(f.slice(4), 63);
    if (n !== null) return { kind: "ran", ran: n };
  }
  if (f.startsWith("Area=")) {
    const n = inRange(f.slice(5), 1);
    if (n !== null) return { kind: "area", area: n };
  }
  return { kind: "raw", text: f };
}

export function formatSubCode(s: SubCode): string {
  switch (s.kind) {
    case "search":
      return "Srch";
    case "colorCode":
      return String(s.code);
    case "ran":
      return `RAN=${s.ran}`;
    case "area":
      return `Area=${s.area}`;
    case "raw":
      return s.text;
  }
}

/** The Site (and Trunk) NAC field (FS2 p.12-13): `Srch` or hex `0`-`FFF`. Null when it is neither. */
export function parseNac(field: string): { search: true } | { search: false; nac: number } | null {
  if (field === "Srch") return { search: true };
  if (!/^[0-9A-Fa-f]{1,3}$/.test(field)) return null;
  return { search: false, nac: parseInt(field, 16) };
}

export function formatNac(nac: number | "Srch"): string {
  return nac === "Srch" ? "Srch" : nac.toString(16).toUpperCase();
}
