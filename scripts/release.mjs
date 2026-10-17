#!/usr/bin/env node
// Cuts a release: a tagged commit that carries dist/ so that
//   npm install github:seesharp15/uniden-api#vX.Y.Z
// needs no build in the consumer. main itself never carries dist/.
//
// Usage: node scripts/release.mjs <version>     (for example 0.1.0)
//
// Steps: the tree must be clean and on main; CHANGELOG.md must have a "## vX.Y.Z" heading;
// bump package.json's version and regenerate docs/openapi.json, which carries it; run the full
// check on that tree; build; commit the bump on main; then make one extra commit that force-adds
// dist/, tag it vX.Y.Z, and move main back to the bump commit. Push main and the tag. Nothing is
// pushed until every step has passed.

import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const version = process.argv[2];
if (!version || !/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(version)) {
  console.error("usage: node scripts/release.mjs <semver>");
  process.exit(2);
}
const tag = `v${version}`;
const sh = (cmd) => execSync(cmd, { stdio: ["ignore", "pipe", "inherit"], encoding: "utf8" }).trim();
const run = (cmd) => execSync(cmd, { stdio: "inherit" });

if (sh("git branch --show-current") !== "main") throw new Error("release from main only");
if (sh("git status --porcelain")) throw new Error("the working tree must be clean");
if (sh(`git tag -l ${tag}`)) throw new Error(`${tag} already exists`);
const changelog = readFileSync("CHANGELOG.md", "utf8");
if (!changelog.includes(`## ${tag}`)) throw new Error(`CHANGELOG.md has no "## ${tag}" section`);

// The version goes in first, so the check runs on the tree that is released: the OpenAPI document
// carries the version and is regenerated with it (v0.1.0's first cut failed its own check there).
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
pkg.version = version;
writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\n");
run("npx tsx scripts/openapi.mjs");
run("npm run check");
run("npm run clean");
run("npm run build");

// A re-cut of a version whose bump is already on main has nothing to commit here.
run("git add package.json docs/openapi.json");
if (sh("git diff --cached --name-only")) run(`git commit -q -m "Release ${tag}"`);
const bump = sh("git rev-parse HEAD");

run("git add -f dist");
run(`git commit -q -m "Release ${tag} (built output)"`);
run(`git tag -a ${tag} -m "Release ${tag}"`);
run(`git reset -q --hard ${bump}`);

run("git push origin main");
run(`git push origin ${tag}`);
console.log(`released ${tag}: install with  npm install github:seesharp15/uniden-api#${tag}`);
