/**
 * A card mounted as mass storage, reached from a browser through the File System Access API
 * (`showDirectoryPicker`, Chromium browsers). Only the parts of the API this adapter uses are typed
 * here, so the package needs no DOM typings beyond `File`.
 */
import { basenameOf, dirnameOf, type CardAdapter, type CardEntry } from "./adapter.js";
import { CARD_ROOT_DIR } from "./layout.js";
import { bytesToLatin1, latin1ToBytes } from "./text.js";

export interface FileHandleLike {
  readonly kind: "file";
  readonly name: string;
  getFile(): Promise<{ size: number; lastModified: number; arrayBuffer(): Promise<ArrayBuffer> }>;
  createWritable(): Promise<{ write(data: Uint8Array): Promise<void>; close(): Promise<void> }>;
}

export interface DirectoryHandleLike {
  readonly kind: "directory";
  readonly name: string;
  getDirectoryHandle(name: string, opts?: { create?: boolean }): Promise<DirectoryHandleLike>;
  getFileHandle(name: string, opts?: { create?: boolean }): Promise<FileHandleLike>;
  removeEntry(name: string, opts?: { recursive?: boolean }): Promise<void>;
  values(): AsyncIterable<FileHandleLike | DirectoryHandleLike>;
  requestPermission?(opts: { mode: "read" | "readwrite" }): Promise<"granted" | "denied" | "prompt">;
}

type Picker = (opts?: { id?: string; mode?: "read" | "readwrite" }) => Promise<DirectoryHandleLike>;
const picker = (): Picker | undefined => (globalThis as { showDirectoryPicker?: Picker }).showDirectoryPicker;

/** Whether this browser can open a folder for writing. */
export const supportsDirectoryPicker = (): boolean => typeof picker() === "function";

export class DirectoryHandleCard implements CardAdapter {
  readonly label: string;

  private constructor(readonly root: DirectoryHandleLike) {
    this.label = root.name;
  }

  /** Asks the user for the card (the card root or its BCDx36HP folder). */
  static async pick(): Promise<DirectoryHandleCard> {
    const pick = picker();
    if (!pick) throw new Error("This browser cannot open a folder for writing; use a Chromium-based browser.");
    return DirectoryHandleCard.fromHandle(await pick({ id: "scanner-card", mode: "readwrite" }));
  }

  /** Wraps a folder handle, descending into BCDx36HP when the handle is the card root. */
  static async fromHandle(handle: DirectoryHandleLike): Promise<DirectoryHandleCard> {
    let root = handle;
    if (handle.name.toUpperCase() !== CARD_ROOT_DIR.toUpperCase()) {
      try {
        root = await handle.getDirectoryHandle(CARD_ROOT_DIR);
      } catch {
        // not there: use the folder the user picked
      }
    }
    if (root.requestPermission && (await root.requestPermission({ mode: "readwrite" })) !== "granted") {
      throw new Error("Write permission to the card was not granted.");
    }
    return new DirectoryHandleCard(root);
  }

  private async dir(path: string, create = false): Promise<DirectoryHandleLike | null> {
    let h = this.root;
    for (const part of path.split("/").filter(Boolean)) {
      try {
        h = await h.getDirectoryHandle(part, { create });
      } catch {
        return null;
      }
    }
    return h;
  }

  async list(dir: string): Promise<CardEntry[]> {
    const h = await this.dir(dir);
    if (!h) return [];
    const out: CardEntry[] = [];
    for await (const e of h.values()) {
      if (e.kind === "file") {
        const f = await e.getFile();
        out.push({ name: e.name, kind: "file", size: f.size, modified: f.lastModified });
      } else out.push({ name: e.name, kind: "dir" });
    }
    return out.sort((a, b) => a.name.localeCompare(b.name));
  }

  async readBytes(path: string): Promise<Uint8Array | null> {
    const d = await this.dir(dirnameOf(path));
    if (!d) return null;
    try {
      const fh = await d.getFileHandle(basenameOf(path));
      return new Uint8Array(await (await fh.getFile()).arrayBuffer());
    } catch {
      return null;
    }
  }

  async readText(path: string): Promise<string | null> {
    const b = await this.readBytes(path);
    return b ? bytesToLatin1(b) : null;
  }

  async writeBytes(path: string, bytes: Uint8Array): Promise<void> {
    const d = await this.dir(dirnameOf(path), true);
    if (!d) throw new Error(`cannot create the folder for ${path}`);
    const w = await (await d.getFileHandle(basenameOf(path), { create: true })).createWritable();
    await w.write(bytes);
    await w.close();
  }

  writeText(path: string, text: string): Promise<void> {
    return this.writeBytes(path, latin1ToBytes(text));
  }

  async remove(path: string): Promise<void> {
    const d = await this.dir(dirnameOf(path));
    if (!d) return;
    try {
      await d.removeEntry(basenameOf(path), { recursive: true });
    } catch {
      // already gone
    }
  }

  async mkdir(dir: string): Promise<void> {
    await this.dir(dir, true);
  }

  async exists(path: string): Promise<boolean> {
    const d = await this.dir(dirnameOf(path));
    if (!d) return false;
    const name = basenameOf(path);
    try {
      await d.getFileHandle(name);
      return true;
    } catch {
      try {
        await d.getDirectoryHandle(name);
        return true;
      } catch {
        return false;
      }
    }
  }
}
