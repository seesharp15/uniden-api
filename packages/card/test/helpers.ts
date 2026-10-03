/** Loads the committed synthetic card (fixtures/card/BCDx36HP/*.txt) under its real file names. */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { MemoryCard } from "../src/index.js";

export const FIXTURES = resolve(import.meta.dirname, "../fixtures");
export const CARD_DIR = join(FIXTURES, "card/BCDx36HP");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

/** Card-relative path (the `.txt` suffix removed) to file text, as committed. */
export function fixtureFiles(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of walk(CARD_DIR)) out[relative(CARD_DIR, p).split("\\").join("/").replace(/\.txt$/, "")] = readFileSync(p, "latin1");
  return out;
}

export const fixture = (cardPath: string): string => readFileSync(join(CARD_DIR, `${cardPath}.txt`), "latin1");

export const fixtureCard = (): MemoryCard => new MemoryCard(fixtureFiles(), "fixture");
