/**
 * How this package reaches a card. Everything above this interface (detecting a card, reading its
 * files, writing a plan in the right order) works the same over any access path: the card mounted as
 * mass storage, the SDS200's FTP server, or the serial file commands. Paths are relative to the
 * `BCDx36HP` folder and use `/`. Text is read and written one byte per character (Latin-1), so any
 * byte on the card survives a read and a write.
 */
import { bytesToLatin1, latin1ToBytes } from "./text.js";

export interface CardEntry {
  name: string;
  kind: "file" | "dir";
  size?: number;
  /** milliseconds since the epoch */
  modified?: number;
}

export interface CardAdapter {
  /** a name for the card a person would recognise (a volume name, a host) */
  readonly label: string;
  /** the entries of a folder; empty when the folder does not exist */
  list(dir: string): Promise<CardEntry[]>;
  /** a file's text, or null when it does not exist */
  readText(path: string): Promise<string | null>;
  readBytes(path: string): Promise<Uint8Array | null>;
  /** writes a file, creating its folder when needed */
  writeText(path: string, text: string): Promise<void>;
  writeBytes(path: string, bytes: Uint8Array): Promise<void>;
  /** removes a file or a folder with its contents; nothing happens when it is not there */
  remove(path: string): Promise<void>;
  mkdir(dir: string): Promise<void>;
  exists(path: string): Promise<boolean>;
  /** free bytes on the card, when the access path can tell */
  freeSpace?(): Promise<number | null>;
}

export const dirnameOf = (p: string): string => (p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "");
export const basenameOf = (p: string): string => (p.includes("/") ? p.slice(p.lastIndexOf("/") + 1) : p);

/** A card held in memory: for tests, previews and building a card image before it is written. */
export class MemoryCard implements CardAdapter {
  readonly label: string;
  readonly files = new Map<string, Uint8Array>();
  readonly dirs = new Set<string>();

  constructor(initial: Readonly<Record<string, string | Uint8Array>> = {}, label = "memory") {
    this.label = label;
    for (const [k, v] of Object.entries(initial)) this.put(k, typeof v === "string" ? latin1ToBytes(v) : v);
  }

  private put(path: string, bytes: Uint8Array): void {
    this.files.set(path, bytes);
    for (let d = dirnameOf(path); d !== ""; d = dirnameOf(d)) this.dirs.add(d);
  }

  list(dir: string): Promise<CardEntry[]> {
    const prefix = dir ? dir.replace(/\/$/, "") + "/" : "";
    const out = new Map<string, CardEntry>();
    for (const [k, v] of this.files) {
      if (!k.startsWith(prefix)) continue;
      const rest = k.slice(prefix.length);
      const name = rest.split("/")[0] ?? rest;
      out.set(name, rest.includes("/") ? { name, kind: "dir" } : { name, kind: "file", size: v.length });
    }
    for (const d of this.dirs) {
      if (!d.startsWith(prefix)) continue;
      const rest = d.slice(prefix.length);
      if (rest && !rest.includes("/")) out.set(rest, { name: rest, kind: "dir" });
    }
    return Promise.resolve([...out.values()].sort((a, b) => a.name.localeCompare(b.name)));
  }

  readText(path: string): Promise<string | null> {
    const b = this.files.get(path);
    return Promise.resolve(b ? bytesToLatin1(b) : null);
  }

  readBytes(path: string): Promise<Uint8Array | null> {
    return Promise.resolve(this.files.get(path) ?? null);
  }

  writeText(path: string, text: string): Promise<void> {
    return this.writeBytes(path, latin1ToBytes(text));
  }

  writeBytes(path: string, bytes: Uint8Array): Promise<void> {
    this.put(path, bytes);
    return Promise.resolve();
  }

  remove(path: string): Promise<void> {
    this.files.delete(path);
    for (const k of [...this.files.keys()]) if (k.startsWith(path + "/")) this.files.delete(k);
    for (const d of [...this.dirs]) if (d === path || d.startsWith(path + "/")) this.dirs.delete(d);
    return Promise.resolve();
  }

  mkdir(dir: string): Promise<void> {
    for (let d = dir; d !== ""; d = dirnameOf(d)) this.dirs.add(d);
    return Promise.resolve();
  }

  exists(path: string): Promise<boolean> {
    return Promise.resolve(this.files.has(path) || this.dirs.has(path));
  }
}
