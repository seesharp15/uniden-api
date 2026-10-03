# uniden-card

Read and write the files on the SD card of a Uniden HomePatrol-family scanner (SDS100, SDS150,
SDS200, BCD436HP, BCD536HP): favorites lists, the profile, the database, discovery sessions and
logs, and the resume file. Every parser keeps a file's records exactly as read, so a file that is
not changed is written back byte for byte. Unknown records and extra fields survive a round trip.

This is an unofficial library. It is not affiliated with or endorsed by Uniden.

```ts
import { detectCard, parseHpdFile, planFavoritesWrite, writePlan } from "uniden-card";
import { LocalCard, findCards } from "uniden-card/node";

const [found] = await findCards();
if (found) {
  const card = new LocalCard(found.path);
  console.log(await detectCard(card));
  const plan = await planFavoritesWrite(card, [{ name: "Riverside", text: hpdText }]);
  await writePlan(card, plan); // writes, deletes app_data.cfg, reads every file back
}
```

## What it covers

| Area | Files | Module |
|---|---|---|
| Favorites lists and database state files | `favorites_lists/f_nnnnnn.hpd`, `HPDB/s_nnnnnn.hpd` | `formats/hpd.ts`, `formats/hpd-schema.ts` |
| Favorites list index | `favorites_lists/f_list.cfg` | `formats/flist.ts` |
| Settings | `profile.cfg` | `formats/profile.ts`, `formats/profile-schema.ts`, `formats/display.ts` |
| Database index | `HPDB/hpdb.cfg` | `formats/hpdb.ts` |
| Database avoids | `HPDB/s_nnnnnn.avd` | `formats/avoid.ts` |
| Discovery sessions and logs | `discvery.cfg`, `discovery/**/summary.log`, `detail.log` | `formats/discovery.ts` |
| Scanner information | `scanner.inf` | `formats/scanner-inf.ts` |
| Resume state | `app_data.cfg` (read only) | `formats/app-data.ts` |
| Field codecs | frequency, CTCSS/DCS/NAC and other sub-audio, TGID by system type, coordinates | `codecs/` |
| The card | paths, file naming and numbering, header lines, ASCII and CR LF, write order, favorites merge | `card/` |

The main entry runs unchanged in a browser, Node and a web worker. `uniden-card/node` adds the
Node-only parts: a card folder on a local disk and a search of mounted volumes.

## Where the facts come from

Every format decision cites a page of Uniden's *SDS100/150/200 File Specification* version 2.00 as
`FS2 p.N` in a code comment. Nothing in this package comes from decompiled vendor software.

Where the specification is silent, the code carries a `// UNVERIFIED: re-derive from FS2 p.N`
comment that says what was chosen and why. These are:

- **CR LF line endings.** FS2 p.6 names ASCII and TAB but no line ending. Real card files use CR LF.
- **Write order.** FS2 p.3 requires deleting `app_data.cfg` when writing program data, but gives no
  order. This package deletes it after the writes, and writes `HPDB/hpdb.cfg` last.
- **Favorites merge.** FS2 p.29 does not say how to number a new list or match an existing one.
  This package matches by exact name and takes the lowest free number.
- **Row order under a system or site** when this package adds a row (FS2 p.11-15). Rows read from a
  file keep their place.
- **`newProfile`** (FS2 p.19). The specification does not say which sections may be left out, and a
  generated profile has not been loaded on a radio. It writes no display customisation rows.
- **`ProductName` values** other than `SDS100` (FS2 p.20).
- **TGID display forms** for the HEX, DEC and IDAS settings (FS2 p.23). The file forms are verified
  against FS2 p.7-8; only the display renderings are unverified.
- **DMS display text** (FS2 p.22).
- **Firmware file names** other than the `.scn` and table names FS2 p.3 lists.

Defaults for new records are the values real SDS100 files carry. FS2 gives value ranges but no
defaults.

The BCD436HP and BCD536HP use the same card layout and header (FS2 p.3, p.10). FS2 does not
otherwise cover them, so their support is unverified beyond the shared layout.

## Access paths

Everything above the `CardAdapter` interface works the same whichever way the card is reached:

- **Mass storage.** The card is mounted as a drive: `LocalCard` in Node, `DirectoryHandleCard` in a
  Chromium browser through the File System Access API, `MemoryCard` for tests and previews.
- **FTP.** An adapter for reaching the card over the network is planned and not written yet.
- **Serial file commands.** An adapter for reaching the card over the serial connection is planned
  and not written yet.

## Development

From the repository root:

```sh
npx vitest run packages/card                 # tests
npx tsc -p packages/card/tsconfig.json --noEmit
(cd packages/card && npx eslint .)           # the package lints itself
(cd packages/card && npm run fixtures)       # regenerate the synthetic test card
```

The test card under `fixtures/card/BCDx36HP/` is synthetic. `scripts/fixture-data.ts` generates
it, and a test proves the committed files equal what the generator builds. Fixture names end in
`.txt`, so no real card file name appears in the repository.
