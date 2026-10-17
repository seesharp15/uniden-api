# Contributing

## Where facts come from

Everything this library knows about a radio lives in `src/data` and is published as JSON
from `uniden-api/data`. The command methods, the validation tables, the documentation pages,
the emulator's menu trees and the test vectors are generated from or checked against that
data. A fact that is not in the data cannot appear in the code or the docs.

Every fact carries a source and one of four marks:

- **measured**: seen on a named radio and firmware, with the bytes sent and received and the date;
- **documented**: a named document and page;
- **inferred**: a reasonable reading from names, reply shape or the older BC/BCD protocol family;
- **conflicting**: sources disagree, all sides cited.

A claim moves up a level only with evidence attached. "Untested" means nobody has tried
it, not that it failed.

## What never goes in this repository

- Uniden's documents (specification PDFs, manuals) or long verbatim tables from them. The
  docs paraphrase and cite page numbers.
- Anything derived from decompiled vendor software.
- Any owner's data: electronic serial numbers, zip codes, coordinates, owner-info lines,
  real favorites lists, systems, talkgroups, recordings or over-the-air captures.
- Card files from a real radio. Fixtures are synthetic, and a test proves each committed
  fixture equals what its generator produces.

`scripts/publish-check.mjs` enforces the mechanical parts of this and runs in `npm run check`.

## Hardware checks

Tests that need a radio are opt-in behind the `UNIDEN_API_PORT` environment variable
naming the serial port. They:

- never raise the volume or the key beep;
- never choose a menu value to see what it does;
- undo every change they make, read the state back, and stop at the first difference from
  the starting state;
- never record See Scanner Information or the location entries;
- never send anything on the deny list in `src/data` (program mode, test mode, debug modes,
  mass storage, power off, the receiver stream, deletes).

`scripts/record-hardware-session.ts` records a session from the radio under the same rules; the
file it writes is reviewed for the names the radio shows before it is committed.

## Toolchain

Node 24 or newer, npm workspaces, strict TypeScript, ESLint 9, Vitest.

```sh
npm install
npm run check        # lint, typecheck, test, publish check
npm run build        # dist/ (never committed on main)
npm run release      # build, verify, commit dist on a tagged release commit
```

Entry points under `src/core`, `src/web`, `src/emulator` and `src/data` must run unchanged
in the browser, Node and a web worker: no Node built-ins, no `process`, `Buffer` or `fs`.
ESLint refuses them there.
