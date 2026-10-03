/**
 * Writes the synthetic test card to `fixtures/card/BCDx36HP/` (see fixture-data.ts).
 *
 * Run from packages/card: npm run fixtures
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { FIXTURE_CARD_DIR, fixtureCard, fixturePath } from "./fixture-data.js";

const fixtures = resolve(import.meta.dirname, "../fixtures");
rmSync(resolve(fixtures, FIXTURE_CARD_DIR), { recursive: true, force: true });
for (const [cardPath, text] of Object.entries(fixtureCard())) {
  const out = resolve(fixtures, fixturePath(cardPath));
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, text, "latin1");
  console.log(`wrote ${fixturePath(cardPath)}`);
}
