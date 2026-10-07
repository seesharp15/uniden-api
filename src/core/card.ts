/**
 * The SD card over serial: program mode (PRG), then DIR, FPR and FRX to read and FTX to write, then
 * MSM,<seconds> to leave. Measured on an SDS100 1.23.15 (2026-10-05, uniden_rosettastone
 * tools/filexfer/FINDINGS.md):
 *
 * - The file commands answer NG outside program mode. PRG answers NG inside a menu.
 * - FRX sends the file's bytes exactly, no header, then SUM=XXXX: the byte sum modulo 65536 in four
 *   uppercase hex digits. FTX takes `FTX,<path>,<size>`, answers FTX,OK, then the bytes, then SUM.
 * - A write sent in one burst lost bytes past a few KB (100 KB in one write left 74,818 on the card) and
 *   the radio waited for the rest; 512-byte pieces 5 ms apart wrote it whole, about 77 KB/s.
 * - There is no way out of program mode but MSM: MSM,<seconds> saves the radio's state to the card
 *   ("Writing to SD card"), shows Mass Storage, and reboots back to Serial mode by itself. The port
 *   drops meanwhile. The save rewrites app_data.cfg, f_list.cfg, profile.cfg and scanner.inf from the
 *   radio's memory, so those written in program mode are lost; list files (f_NNNNNN.hpd) are kept.
 * - A status push (PSI) still running would mix its documents into a file read, so it is stopped first.
 */
import { CommandRefused, CommandTimeout, ProtocolError } from "./errors.js";
import type { Scanner } from "./scanner.js";

export interface CardEntry {
  name: string;
  isDir: boolean;
  /** As the radio gives it: YYYY/MM/DD_HH:MM:SS. */
  date: string;
  size: number | null;
}

export interface CardFile {
  data: Uint8Array;
  /** The SUM the radio sent, and whether the bytes match it. */
  sum: string;
  sumOk: boolean;
}

/** The radio's checksum for a file: the byte sum modulo 65536, four uppercase hex digits. */
export function cardChecksum(data: Uint8Array): string {
  let sum = 0;
  for (const b of data) sum += b;
  return (sum % 65536).toString(16).toUpperCase().padStart(4, "0");
}

const sumOk = (data: Uint8Array, reported: string) => /^[0-9A-Fa-f]+$/.test(reported) && parseInt(reported, 16) === parseInt(cardChecksum(data), 16);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Enters program mode: the status push is stopped (and what it had queued allowed to arrive), then PRG.
 * Inside a menu PRG is refused (NG): leave the menu first.
 */
export async function enterProgramMode(scanner: Scanner, options: { settleMs?: number; replyMs?: number; enterMs?: number } = {}): Promise<void> {
  await scanner.push(0);
  // documents already queued keep arriving for a moment after PSI,0
  await sleep(options.settleMs ?? 600);
  // PRG, FTX and MSM are on the deny list for automated runs: these routines are the deliberate use of them.
  // The SDS100 often enters program mode without answering PRG for over 10 s (FINDINGS 2026-10-06), so the
  // answer is waited for briefly, then DIR asks whether it is in: NG outside program mode, a listing inside.
  let reply: Awaited<ReturnType<Scanner["connection"]["request"]>> | null = null;
  try {
    reply = await scanner.connection.request("PRG", [], { timeout: options.replyMs ?? 2_000, allowDenied: true, onTimeout: "abandon" });
  } catch (error) {
    if (!(error instanceof CommandTimeout)) throw error;
  }
  if (reply) {
    if (reply.fields[0] !== "OK") throw new ProtocolError(`PRG answered ${[reply.command, ...reply.fields].join(",")}`);
    return;
  }
  for (const until = Date.now() + (options.enterMs ?? 20_000); Date.now() < until; await sleep(750)) {
    try {
      await listCardFolder(scanner, "/BCDx36HP");
      return;
    } catch {
      // not in program mode yet (DIR answered NG), or no answer
    }
  }
  throw new ProtocolError("PRG answered nothing, and the radio never came into program mode");
}

/** DIR,<path> in program mode: the folder's files and folders, in the radio's order. */
export async function listCardFolder(scanner: Scanner, path: string): Promise<CardEntry[]> {
  const reply = await scanner.connection.request("DIR", [path], { timeout: 10_000 });
  const root = reply?.xml;
  if (root?.tag !== "DirInfo") throw new ProtocolError(`DIR,${path} answered no DirInfo document`);
  return root.children
    .filter((c) => c.tag === "DIR" || c.tag === "FILE")
    .map((c) => ({ name: c.attributes.Name ?? "", isDir: c.tag === "DIR", date: c.attributes.Date ?? "", size: c.attributes.Size !== undefined ? Number(c.attributes.Size) : null }));
}

/** FPR then FRX in program mode: one file, whole, with the radio's checksum checked. */
export function readCardFile(scanner: Scanner, path: string, options: { idleMs?: number } = {}): Promise<CardFile> {
  const conn = scanner.connection;
  return conn.transaction(async () => {
    const opened = await conn.send("FPR", [path], { timeout: 10_000 });
    if (opened?.fields[0] !== "OK" || !/^\d+$/.test(opened.fields[1] ?? "")) throw new CommandRefused("FPR", "ERR", opened?.fields[1], `FPR,${path} answered ${opened ? opened.fields.join(",") : "nothing"}`);
    const size = Number(opened.fields[1]);
    conn.expectRaw("FRX", size);
    conn.holdFor("SUM");
    // a file of several hundred KB takes a few seconds at about 150 KB/s
    const timeout = (options.idleMs ?? 10_000) + size / 50;
    const body = await conn.send("FRX", [], { timeout });
    const data = body?.binary ?? new Uint8Array(0);
    const sum = await conn.receive("SUM", { timeout: 10_000 });
    const reported = sum.fields[0] ?? "";
    return { data, sum: reported, sumOk: sumOk(data, reported) };
  });
}

/**
 * FTX in program mode: `FTX,<path>,<size>`, FTX,OK, then the bytes in `chunk`-byte pieces `paceMs` apart,
 * then the radio's SUM. A file of that name is replaced. The radio's checksum must match, or this throws.
 */
export function writeCardFile(scanner: Scanner, path: string, data: Uint8Array, options: { chunk?: number; paceMs?: number } = {}): Promise<{ sum: string }> {
  const conn = scanner.connection;
  const chunk = options.chunk ?? 512;
  const pace = options.paceMs ?? 5;
  return conn.transaction(async () => {
    const opened = await conn.send("FTX", [path, data.length], { timeout: 10_000, allowDenied: true });
    if (opened?.fields[0] !== "OK") throw new CommandRefused("FTX", "ERR", opened?.fields[1], opened?.fields[1] === "0002" ? "the card is full" : `cannot open ${path}`);
    await sleep(100);
    conn.holdFor("SUM");
    for (let at = 0; at < data.length; at += chunk) {
      await conn.writeRaw(data.subarray(at, at + chunk));
      if (pace) await sleep(pace);
    }
    const sum = await conn.receive("SUM", { timeout: 15_000 });
    const reported = sum.fields[0] ?? "";
    if (!sumOk(data, reported)) throw new ProtocolError(`FTX of ${path}: the radio's SUM=${reported} does not match ${cardChecksum(data)}`);
    return { sum: reported };
  });
}

/**
 * Leaves program mode with MSM,<seconds>: the radio saves its state, shows Mass Storage and reboots back
 * to Serial mode by itself about that many seconds later. The port drops, so no reply is waited for.
 */
export async function leaveProgramMode(scanner: Scanner, seconds = 1): Promise<void> {
  await scanner.connection.request("MSM", [seconds], { response: false, allowDenied: true });
}
