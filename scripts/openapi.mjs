#!/usr/bin/env node
// Writes docs/openapi.json: the OpenAPI document of the HTTP service, built from the handler
// table with no radio attached. The table needs a Scanner, so this one talks to a scripted port
// that never answers; building the routes sends nothing. The Python client in python/ is
// generated from the file this writes.
//
//   npx tsx scripts/openapi.mjs           write docs/openapi.json
//   npx tsx scripts/openapi.mjs --check   fail if the committed file differs from the table

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Connection, Scanner, ScriptedPort, classifierFrom, createApi, openApiDocument } from "../src/core/index.js";
import { COMMANDS, ENUMS, MODEL_RECORDS, SCAN_RULES, SENTINELS } from "../src/data/index.js";

const check = process.argv.includes("--check");
const root = new URL("..", import.meta.url).pathname;
const out = join(root, "docs/openapi.json");
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

const connection = new Connection(new ScriptedPort({ handler: () => undefined }), { classifier: classifierFrom(COMMANDS) });
await connection.open();
const scanner = new Scanner(connection, { commands: COMMANDS, enums: ENUMS, scanRules: SCAN_RULES, sentinels: SENTINELS, models: MODEL_RECORDS });
const api = createApi(scanner);
const text = JSON.stringify(openApiDocument(api.routes, { version }), null, 2) + "\n";
await api.close();
await connection.close();

const operations = Object.values(JSON.parse(text).paths).reduce((n, methods) => n + Object.keys(methods).length, 0);
if (check) {
  let committed = "";
  try {
    committed = readFileSync(out, "utf8");
  } catch {
    /* missing counts as different */
  }
  if (committed !== text) {
    console.error("openapi: docs/openapi.json is stale; run `npx tsx scripts/openapi.mjs`");
    process.exit(1);
  }
  console.log(`openapi: docs/openapi.json is current (${operations} operations)`);
} else {
  writeFileSync(out, text);
  console.log(`openapi: wrote docs/openapi.json (${operations} operations)`);
}
