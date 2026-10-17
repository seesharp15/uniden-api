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
| Timing | GSI trails the screen by 1.5 s; MSI describes the previous level briefly after a key; switching a favorites list (Select Lists to Monitor) silences the radio for `listLoadMs` from the toggle |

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

## Conformance, faults and sessions

`npm run conformance` runs `test/conformance`: the library's own device layer against the emulator.

- `commands.test.ts` has an entry for every command record that carries a measurement on hardware (39 today): 32 are driven through the typed `Scanner`, the routines or a raw request and held to the measured reply; 7 are listed as not emulated with the reason (the card commands, the HomePatrol tab layer beyond `AUF`, `WIN`, and the debug and test modes). A behavior a measurement describes that the emulator does not model is recorded as a gap and printed at the end of the run, never hidden. A new measured record with no entry fails the first test.
- `faults.test.ts` wraps the emulator's port in a `FaultyPort` (`uniden-api` core): bytes dropped from a reply, replies delayed past the timeout, and bytes pushed in that nobody asked for, on top of the emulator's own knobs (the lags, the 256-byte buffer, a mode changed behind the client's back).
- `session.test.ts` replays every session under `fixtures/sessions/` through a `SessionPort`: every line the library sends must equal the recorded one, byte for byte, in order; a departure fails at the exchange where it happens. `scripts/record-session.ts` records `sds100-first-session.json` from the emulator on a frozen clock, and the suite proves the committed file equals a fresh recording. `scripts/record-hardware-session.ts` records the same script from a radio on `UNIDEN_API_PORT` into `<model>-hardware-session.json`, after replaying the fresh recording to prove it holds.

## What it does not do

It does not decode audio, search, or run a database, and it has no card: the file commands answer `NG`, and the card routines are tested on a scripted radio built from the measurements (`test/card.test.ts`). Commands that would change the owner's data or the firmware answer as the radio does but change nothing. Behavior that has not been measured on a radio stays out: the `InfoArea1` text for holds other than a site hold, the `KEY` modes L and H, and the location entry are examples. `test/emulator.test.ts` compares its output with captures from the owner's SDS100, and the conformance run lists what is measured but not modeled; a capture that disagrees is a bug in the emulator.
