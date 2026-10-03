/**
 * Node only (`uniden-card/node`): a card mounted as mass storage on this machine, and a search of
 * where removable volumes mount (macOS `/Volumes`, Linux `/media`, `/mnt`, `/run/media`, Windows
 * drive letters) for a folder holding `BCDx36HP/scanner.inf`.
 */
import { constants } from "node:fs";
import { access, mkdir, readdir, readFile, rm, stat, statfs, writeFile } from "node:fs/promises";
import { userInfo } from "node:os";
import { basename, dirname, join, resolve, sep } from "node:path";
import type { CardAdapter, CardEntry } from "./card/adapter.js";
import { detectCard, type CardInfo } from "./card/detect.js";
import { CARD_ROOT_DIR, FAVORITES_DIR, PROFILE_CFG, SCANNER_INF } from "./card/layout.js";

const missing = (e: unknown): boolean => {
  const code = (e as { code?: unknown }).code;
  return code === "ENOENT" || code === "ENOTDIR";
};

/** A card folder (the BCDx36HP folder, or a copy of one) in the local file system. */
export class LocalCard implements CardAdapter {
  readonly root: string;
  readonly label: string;

  constructor(root: string, label?: string) {
    this.root = resolve(root);
    this.label = label ?? (basename(this.root) || this.root);
  }

  /** A card-relative path as an absolute one; refuses anything that would leave the card folder. */
  private abs(p: string): string {
    const full = resolve(this.root, p);
    if (full !== this.root && !full.startsWith(this.root + sep)) throw new Error(`path outside the card: ${p}`);
    return full;
  }

  async list(dir: string): Promise<CardEntry[]> {
    let entries;
    try {
      entries = await readdir(this.abs(dir), { withFileTypes: true });
    } catch (e) {
      if (missing(e)) return [];
      throw e;
    }
    const out: CardEntry[] = [];
    for (const e of entries) {
      if (e.name.startsWith(".")) continue;
      if (e.isDirectory()) out.push({ name: e.name, kind: "dir" });
      else if (e.isFile()) {
        try {
          const s = await stat(join(this.abs(dir), e.name));
          out.push({ name: e.name, kind: "file", size: s.size, modified: s.mtimeMs });
        } catch {
          out.push({ name: e.name, kind: "file" });
        }
      }
    }
    return out.sort((a, b) => a.name.localeCompare(b.name));
  }

  async readText(path: string): Promise<string | null> {
    try {
      return await readFile(this.abs(path), "latin1");
    } catch (e) {
      if (missing(e)) return null;
      throw e;
    }
  }

  async readBytes(path: string): Promise<Uint8Array | null> {
    try {
      return new Uint8Array(await readFile(this.abs(path)));
    } catch (e) {
      if (missing(e)) return null;
      throw e;
    }
  }

  async writeText(path: string, text: string): Promise<void> {
    const full = this.abs(path);
    await mkdir(dirname(full), { recursive: true });
    await writeFile(full, text, "latin1");
  }

  async writeBytes(path: string, bytes: Uint8Array): Promise<void> {
    const full = this.abs(path);
    await mkdir(dirname(full), { recursive: true });
    await writeFile(full, bytes);
  }

  async remove(path: string): Promise<void> {
    await rm(this.abs(path), { force: true, recursive: true });
  }

  async mkdir(dir: string): Promise<void> {
    await mkdir(this.abs(dir), { recursive: true });
  }

  async exists(path: string): Promise<boolean> {
    try {
      await access(this.abs(path));
      return true;
    } catch {
      return false;
    }
  }

  async freeSpace(): Promise<number | null> {
    try {
      const s = await statfs(this.root);
      return s.bsize * s.bavail;
    } catch {
      return null;
    }
  }
}

/** A card found on an attached volume. */
export interface FoundCard {
  /** the BCDx36HP folder */
  path: string;
  /** the volume it was found on */
  mount: string;
  /** the volume's name, as a person knows the drive */
  name: string;
  writable: boolean;
}

const isDir = async (p: string): Promise<boolean> => {
  try {
    return (await stat(p)).isDirectory();
  } catch {
    return false;
  }
};

const dirEntries = async (p: string): Promise<{ name: string; isDirectory(): boolean; isSymbolicLink(): boolean }[]> => {
  try {
    return await readdir(p, { withFileTypes: true });
  } catch {
    return [];
  }
};

/** A child's real path whatever its case on disk (FAT volumes vary), or null. */
async function childNamed(dir: string, name: string): Promise<string | null> {
  const want = name.toLowerCase();
  for (const e of await dirEntries(dir)) if (e.name.toLowerCase() === want) return join(dir, e.name);
  return null;
}

const CARD_MARKERS = [SCANNER_INF, FAVORITES_DIR, PROFILE_CFG];

/** Whether a folder looks like a card's BCDx36HP folder. */
export async function looksLikeCardDir(dir: string): Promise<boolean> {
  if (!(await isDir(dir))) return false;
  for (const m of CARD_MARKERS) if (await childNamed(dir, m)) return true;
  return false;
}

/** The BCDx36HP folder on a volume, or the folder itself when it is one; null otherwise. */
export async function cardDirIn(mount: string): Promise<string | null> {
  const inner = await childNamed(mount, CARD_ROOT_DIR);
  if (inner && (await looksLikeCardDir(inner))) return resolve(inner);
  const named = basename(mount).toLowerCase() === CARD_ROOT_DIR.toLowerCase();
  if ((named && (await looksLikeCardDir(mount))) || (await childNamed(mount, SCANNER_INF))) return resolve(mount);
  return null;
}

/** Where removable volumes appear on this platform. */
export function mountContainers(): string[] {
  if (process.platform === "darwin") return ["/Volumes"];
  if (process.platform === "win32") return [];
  let user = "";
  try {
    user = userInfo().username;
  } catch {
    // no user name: skip the per-user mount folders
  }
  return ["/media", "/mnt", "/run/media", ...(user ? [`/media/${user}`, `/run/media/${user}`] : [])];
}

async function canWrite(dir: string): Promise<boolean> {
  try {
    await access(dir, constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

/**
 * Looks through attached volumes for cards. `extraPaths` are volumes or card folders to check as
 * well; `containers` replaces the platform's mount folders (pass `[]` to check only `extraPaths`,
 * which keeps a test independent of whatever is plugged in).
 */
export async function findCards(opts: { extraPaths?: readonly string[]; containers?: readonly string[] } = {}): Promise<FoundCard[]> {
  const mounts = [...(opts.extraPaths ?? [])];
  if (process.platform === "win32" && opts.containers === undefined) for (const l of "DEFGHIJKLMNOPQRSTUVWXYZ") mounts.push(`${l}:${sep}`);
  for (const c of opts.containers ?? mountContainers()) {
    for (const e of await dirEntries(c)) {
      if (e.name.startsWith(".") || e.isSymbolicLink() || !e.isDirectory()) continue;
      mounts.push(join(c, e.name));
    }
  }
  const out: FoundCard[] = [];
  const seen = new Set<string>();
  for (const mount of mounts) {
    let path: string | null = null;
    try {
      path = await cardDirIn(mount);
    } catch {
      continue;
    }
    if (!path || seen.has(path)) continue;
    seen.add(path);
    out.push({ path, mount, name: basename(mount) || mount, writable: await canWrite(path) });
  }
  return out;
}

/** Found cards with what {@link detectCard} reads from each. */
export async function describeCards(cards: readonly FoundCard[]): Promise<(FoundCard & { info: CardInfo })[]> {
  return Promise.all(cards.map(async (c) => ({ ...c, info: await detectCard(new LocalCard(c.path, c.name)) })));
}

export * from "./index.js";
