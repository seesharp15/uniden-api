# The SDS100 emulator

`uniden-api/emulator` is a radio in software. It answers the remote protocol the way an SDS100 on firmware 1.23.15 does, with the real parser's quirks and the measured timings, so test frameworks and demos can run without a radio and without a port.

It is a model of the radio, not a recording of screens: a scenario describes what the radio has loaded, the menu engine walks the same menu tree the documentation is generated from, and the renderers print the screen and the XML documents byte for byte in the radio's formats.

```ts
import { Connection, Scanner, classifierFrom } from "uniden-api";
import { createEmulator } from "uniden-api/emulator";
import { COMMANDS, ENUMS, MODEL_RECORDS, SCAN_RULES, SENTINELS } from "uniden-api/data";

const emulator = createEmulator();                    // the synthetic scenario
const connection = new Connection(emulator.port, { classifier: classifierFrom(COMMANDS) });
await connection.open();
const scanner = new Scanner(connection, { commands: COMMANDS, enums: ENUMS, scanRules: SCAN_RULES, sentinels: SENTINELS, models: MODEL_RECORDS });
await scanner.openMenu("TOP");
console.log((await scanner.menu())?.attributes.Value);   // "Set Scan Selection"
emulator.stop();
```

## What it reproduces

| Area | Behavior |
|---|---|
| Parser | Field count checked, values not: `VOL,99` answers `OK` and clamps; a value the radio cannot read becomes 0; an unknown name answers bare `ERR`; `MNU` with an unknown id answers `OK` and opens the main menu |
| Modes | `NG` from `FQK`, `SQK`, `DQK` and `QSH` inside a menu; `ERR` from `SVC` there; `MSI` outside a menu, and on a Press Any Key screen, is the `TypeError` document |
| Buffer | A 256-byte line is answered; 257 bytes wedge the link until the port reopens; 258 answer `ERR` |
| Program mode | `PRG` answers `OK`, the keypad locks, `EPG` answers `ERR`, menus refuse; only `reset()` (the power cycle) leaves |
| Screens | The 17-line scanning screen with three large lines, the 10-line menu screen with the cursor row starred, the two-line popup form, the volume and squelch bar |
| GSI | The ScannerInfo document in the radio's element and attribute order, with `4294967295` for an unnamed object, `NAC Search` in `SAS`, `SITE HOLD` in `InfoArea1`, and the popup text with `&#xD;` between lines |
| MSI | 20 items per page with a `Footer`, the radio's spacing quirks, items hidden from the listing but present on the screen, `TypeInput` with `MaxLength` and `EnableKeys` |
| GLT | Favorites lists, systems, departments, sites, channels, paged by 20 |
| Menus | The knob moves and wraps; E enters, takes a value or flips an On/Off row; Menu goes up with the cursor kept and from the main menu back to scanning; soft key 1 and Avoid leave; value lists reopen on the current setting; Set Date asks the year, then the month, then the day |
| Keys while scanning | Func lights for 4 s; a popup shows for 2 s and swallows the next key; the knob push enters volume (or squelch with Func) and idles out after 10 s; a digit opens Quick Key Navigation; holds, Close Call and the attenuator toggle with their popups |
| Timing | GSI trails the screen by 1.5 s; MSI describes the previous level briefly after a key; switching a favorites list silences the radio while it loads |

Every timer is injectable, so a test runs on fake time and asserts the 4 s and the 2 s exactly.

## Scenarios

A scenario is what the radio has loaded: favorites lists with quick keys, systems with sites and departments, channels with frequencies or talkgroups, and the settings. The library ships one synthetic scenario; nothing in it comes from a real radio. Pass your own as `scenario`.

```ts
const emulator = createEmulator({
  scenario,                         // a Scenario object, version 1
  timing: { gsiLagMs: 0 },          // turn a quirk off for a focused test
  clock: () => fakeNow,             // the radio's clock
  timers: fakeTimers,               // setTimeout and clearTimeout
  seed: 7,                          // which channels receive
});
```

### A scenario from a real card

The converter builds a scenario from the files on a card, or a copy of them: the favorites index, every favorites list file, and the profile's service types. The emulator then scans the same lists, systems, sites, departments and channels as the radio the card came from.

```sh
npx tsx scripts/scenario-from-card.mjs --card local/card --out local/scenario.json
npx uniden-api emulate --scenario local/scenario.json
npx uniden-api crawl --emulator --scenario local/scenario.json
```

A scenario built from a real card carries the owner's names, so it belongs under `local/`, which git and the publish check ignore. `--scrub` replaces every name with a generic one for a scenario that may leave the machine. The file's system types are mapped to the words GSI prints: `P25Standard` to `P25 Trunk` (measured), the others by the specification's vocabulary (inferred).

`emulator.radio` is the model behind the port: read `volume`, `holds`, `menu.level`, `screenKind()`, or call `reply(line)` directly for a unit test that needs no connection. `snapshot()` and `restore()` save and reload the state.

## What it does not do

It does not decode audio, search, or run a database. Commands that would change the owner's data or the firmware answer as the radio does but change nothing. Behavior that has not been measured on a radio stays out: the `InfoArea1` text for holds other than a site hold, the `KEY` modes L and H, and the location entry are examples. The conformance tests in `test/emulator.test.ts` compare its output with captures from the owner's SDS100; a new capture that disagrees is a bug in the emulator.
