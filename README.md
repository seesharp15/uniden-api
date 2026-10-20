# uniden-api

uniden-api is a TypeScript library that drives a line of radio receivers over a serial text protocol that was never fully published, and it ships the protocol itself as data. Every command the library knows is a record with its wire form, its argument rules, what it does to the device and how that is known: documented by the maker, reported by other people, or measured on the hardware. A typed command layer validates every argument before it reaches the wire, because the device answers `OK` to values it cannot use. The connection sends one request at a time, treats a timeout as an unknown outcome and closes rather than guess, and never retries. Commands that can lock the device, reboot it or drop the port are refused unless the caller opts in. A software emulator answers the protocol byte for byte, so the library, the conformance suite and any client can run with no hardware.

The devices are the Uniden SDS100, SDS150, SDS200, BCD436HP and BCD536HP, handheld and mobile receivers that step through many frequencies and talkgroups and stop on whichever is transmitting. They expose the protocol on a USB serial port. Nothing in this repository requires having seen one.

**Status:** version 0.1.0 is the first release and a pre-release: the typed command layer, the routines and the HTTP API can still change before 1.0, and every breaking change is named in [CHANGELOG.md](CHANGELOG.md). It is tagged on GitHub as `v0.1.0` and not yet published to npm.

## Components

```mermaid
flowchart LR
  subgraph client [Client]
    App[Browser app or Node program]
  end
  subgraph lib [uniden-api core]
    Scanner[Scanner: typed commands,<br/>argument validation]
    Routines[Routines: holds, resume,<br/>monitor lists, audio feed, card]
    Conn[Connection: one in flight,<br/>timeouts, deny list, read-only]
    Framing[Framing: Latin-1 lines,<br/>XML, binary, tab layer]
    Api[HTTP route table<br/>and OpenAPI]
  end
  subgraph data [uniden-api/data]
    Cmds[commands.json<br/>225 records]
    Enums[enums, menu trees,<br/>scan-state rules, glyphs]
  end
  subgraph ports [Ports]
    Web[Web Serial]
    Node[Node serialport]
    Tcp[TCP bridge]
    Emu[Emulator]
    Faulty[FaultyPort]
    Session[SessionPort]
  end
  App --> Scanner
  App --> Routines
  App --> Api
  Api --> Scanner
  Routines --> Scanner
  Scanner --> Conn
  Conn --> Framing
  Framing --> ports
  Cmds --> Scanner
  Cmds --> Conn
  Enums --> Scanner
  Cmds --> Emu
  Enums --> Emu
  Faulty --> Emu
  Node --> Radio[(Radio)]
  Web --> Radio
  Tcp --> Radio
```

The data package feeds three things: the typed command layer (validation and the classifier that tells the connection each command's effect), the emulator (which answers from the same records, menu trees and enumerations), and the documentation (every command page is generated from its record).

## One request

A client asks the library to hold the current channel and confirm it. The routine reads the device's state, sends the hold against the object the state names, and confirms by reading the state back, because the device's `OK` says only that the line parsed.

```mermaid
sequenceDiagram
  participant C as Client
  participant R as applyHold (routine)
  participant S as Scanner
  participant K as Connection
  participant D as Radio or emulator
  C->>R: applyHold(scanner, "channel", true)
  R->>S: snapshotNow()
  S->>K: send("GSI")
  K->>D: GSI\r
  D-->>K: GSI,<XML>,\r<ScannerInfo ...>\r
  K-->>S: frame (XML document)
  S-->>R: snapshot: mode, channel index, DB_Counter
  R->>S: send("HLD", ["CFREQ", index, parent])
  S->>S: validate target against enums; refuse if DB_Counter changed
  S->>K: send
  K->>K: classifier: HLD is reversible, not denied
  K->>D: HLD,CFREQ,107,\r
  D-->>K: HLD,OK\r
  K-->>R: frame
  loop until Hold="On" or the timeout
    R->>S: snapshotNow()
    S->>K: GSI
    K->>D: GSI\r
    D-->>K: ScannerInfo with Hold="On"
  end
  R-->>C: { confirmed: true, observed: true, waited: ms, state }
```

## Device safety

The library validates every argument against the data before sending, because the device checks only how many fields a line has. It refuses a line over the device's 256-byte receive buffer, because one byte more leaves the link dead until it is reopened. One request is in flight at a time; a reply is matched by its command name, since the protocol has no transaction ids. A timeout closes the connection and raises `CommandTimeout` with `outcome: "unknown"`, because a late reply would answer the next request; a request known to be slow can ask to be abandoned instead, and its late reply is then discarded. Nothing is retried automatically. Every command carries an effect class (`read-only`, `reversible`, `setting`, `destructive`, `hazardous`), a connection can be opened read-only, and the 29 commands on the deny list (program mode, mass storage, power off, test and debug modes, deletes, the sub-CPU keys) are refused unless the caller passes `allowDenied`. Routines read the state back after every change. The rules and their measurements are in [docs/protocol.md](docs/protocol.md) and [docs/hidden-and-debug.md](docs/hidden-and-debug.md).

## What the conformance suite shows

The suite runs the package's own device layer against the emulator (`npm run conformance`, [test/conformance](test/conformance), also in CI).

| Measure | Number |
|---|---|
| Command records in the data package | 225 |
| Records with a measurement on hardware | 39 |
| Of those, checked through the library against the emulator | 32 |
| Not emulated, each listed with its reason | 7 (`DIR`, `FPR`, `FTX`, `RMT`, `WIN`, `RDB`, `TST`) |
| Measured behaviors the emulator does not model yet, printed by the run | 9 |
| Framing vectors (bytes in, frames out), encoding vectors, tab-layer vectors | 17, 10, 2 |
| Fault-injection cases (dropped bytes, slow replies, unexpected replies, mode desync, the buffer, the lag) | 11 |
| Exchanges in the recorded session replayed byte for byte | 26 |

A new measured record with no entry in the suite fails the first test. The card commands (`DIR`, `FPR`, `FRX`, `FTX`) are covered by a scripted radio built from the same measurements in [test/card.test.ts](test/card.test.ts).

## Protocol work

Uniden's Remote Command Specification documents 36 commands for these devices. The data package holds 225 records across four protocols: the remote protocol (85 records, the 36 documented ones among them), the HomePatrol tab layer (2), the SDS100 sub-CPU console (88) and the 2004 BC/BCD lineage (50). Each record carries a `status` (`documented`, `undocumented`, `preliminary`, `legacy`), a `confidence` (`measured`, `documented`, `reported`, `inferred`, `conflicting`), its `sources` with page numbers, per-model availability, and for each form of the command its request syntax, typed fields with ranges, reply pattern, `effect` class and `requires` (scan mode, not in a menu, program mode, and so on). The counts by confidence are 34 measured, 59 documented, 33 reported, 79 inferred and 20 conflicting. The measured ones come from one SDS100 on firmware 1.23.15 between September and October 2026, each with the bytes sent and received and the date. The reported ones come from other people's tested work, cited on [docs/sources.md](docs/sources.md): a community command sieve from 2018, sdsctl, radiocli, scanner-manager and the maker's own client software. Where sources disagree, [docs/errata.md](docs/errata.md) shows each side. The generated reference is [docs/commands/index.md](docs/commands/index.md), one page per command, with a mark on every claim.

## The emulator and the test vectors

`uniden-api/emulator` is an SDS100 on firmware 1.23.15 as a state machine: a scenario says what the device has loaded, a menu engine walks the same menu tree the documentation is generated from, and the renderers print the screen and the XML documents byte for byte in the device's formats. It reproduces the parser's quirks (field count checked, values not; a bare `ERR` for an unknown name; `NG` for a command refused in a menu; the 256-byte buffer and the wedge at 257), program mode with no exit but a reopen, the 17-line screen with its glyph bytes, the `ScannerInfo` document in the device's element order, paged list replies, the menus, and the measured timings on injectable clocks (a popup swallows the next key for 2 s, GSI trails the screen by 1.5 s, a list load silences the device). `FaultyPort` wraps any port and drops bytes, delays replies or pushes bytes the client never asked for. `RecordingPort` captures a session and `SessionPort` replays one, refusing the first line that departs from the recording. The framing vectors in [fixtures/vectors](fixtures/vectors) are language-neutral: bytes in and frames out, each case stating where its shape came from. Running the framing vectors against RadioFreq's in-page decoder in its Phase A found two guards that encoder lacked: a tab inside a parameter was refused, and a line over the 256-byte buffer was not. Details in [docs/emulator.md](docs/emulator.md).

## Running it with no hardware

```sh
npm install
npm run conformance                 # the device layer against the emulator
npx uniden-api emulate --tcp-port 5000          # the emulator on a socket
npx uniden-api serve --tcp 127.0.0.1:5000       # the HTTP API on it, OpenAPI at /openapi.json
npx uniden-api crawl --emulator                 # the read-only menu crawler
```

In code:

```ts
import { Connection, Scanner, applyHold, classifierFrom } from "uniden-api";
import { COMMANDS, ENUMS, MODEL_RECORDS, SCAN_RULES, SENTINELS } from "uniden-api/data";
import { createEmulator } from "uniden-api/emulator";

const emulator = createEmulator();
const connection = new Connection(emulator.port, { timeout: 3000, classifier: classifierFrom(COMMANDS) });
await connection.open();
const scanner = new Scanner(connection, { commands: COMMANDS, enums: ENUMS, scanRules: SCAN_RULES, sentinels: SENTINELS, models: MODEL_RECORDS });
console.log(await scanner.identity());                 // { model: "SDS100", firmware: "Version 1.23.15" }
await scanner.setLevel("VOL", 6);
console.log(await scanner.level("VOL"));               // 6, read back: OK is not proof
console.log((await applyHold(scanner, "channel", true)).confirmed);
await connection.close();
emulator.stop();
```

For a real device, replace the port: `new NodeSerialPort("/dev/cu.usbmodem11101")` from `uniden-api/node`, or `await requestPort()` from `uniden-api/web` in a Chromium browser.

With a radio on the USB port, one command records the session the replay test uses from the radio itself, in the same format as the synthetic one:

```sh
UNIDEN_API_PORT=/dev/cu.usbmodem11101 npx tsx scripts/record-hardware-session.ts
```

It leaves the radio as it found it (the volume is set to the value it read, the hold and the menu are released, scanning resumes), replays the fresh recording through the library before keeping it, and writes `fixtures/sessions/<model>-hardware-session.json`, which the conformance suite then replays byte for byte beside the synthetic session. The file carries the names the radio shows; review it before committing it.

## Installing

```sh
npm install uniden-api
npm install serialport   # only for a real device from Node
```

Releases are also tagged commits that include the built JavaScript and type declarations, so the same version installs from GitHub with no build step: `npm install github:seesharp15/uniden-api#v0.1.0`.

Node 24 or newer for the Node entry point; a Chromium-based desktop browser for Web Serial. ESM only.

| Entry point | Runs in | Holds |
|---|---|---|
| `uniden-api` | browser, Node, worker | Port interface, framing, connection, typed commands, scan state, display model, routines, the HTTP handler table, the fault and session ports, errors. No runtime dependencies, no Node built-ins. |
| `uniden-api/web` | browser | Web Serial helpers: support detection, port request filtered to Uniden's vendor id, reuse of a granted port, user-fit error messages. |
| `uniden-api/node` | Node | `serialport` adapter, TCP adapter, the HTTP server and CLI (`ports`, `identify`, `serve`, `crawl`, `emulate`). |
| `uniden-api/emulator` | browser, Node | The SDS100 emulator. |
| `uniden-api/data` | anywhere, also as JSON | Every command with its syntax, validation rules, effect class and model matrix; per-model value ranges and menu trees; the glyph map; the scan-state rules; enumerations. |

The knowledge base behind the data (protocol, commands, state and display, lists and menus, files and the card, one page per model) lives in [docs/](docs/) and is generated from the same records.

## Design notes and limitations

- The emulator models one device, the SDS100 on firmware 1.23.15. The other models rest on the maker's documents and on reports, and each model page says which.
- The protocol has no transaction ids, so a timeout cannot be resolved; the library fails closed by design.
- Display text is not UTF-8. Frames are decoded as Latin-1 byte for byte, and the device's glyph bytes are kept for the display model.
- Program mode (`PRG`) has no exit on this firmware; `MSM` saves and reboots the device, and the port drops. The BCD436HP has no program mode at all.
- The emulator has no card: the file commands answer `NG`, and the card routines are tested on a scripted radio built from the measurements.
- The conformance run prints the measured behaviors the emulator does not model yet; they are gaps, not failures, until the emulator grows into them.
- One process owns the port. On macOS a second process can open the same device and silently take bytes; the Node adapter refuses a device another process holds.
- Measurements were made on one radio by one person. A claim moves up a confidence level only with evidence attached.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md): where facts come from, what never goes in this repository, the hardware checks, and the toolchain (`npm run check`, `npm run conformance`, `npm run build`, `npm run release`).

## Not affiliated with Uniden

This is an independent project. It is not affiliated with, endorsed by or sponsored by Uniden. Uniden, HomePatrol, SDS100, SDS150, SDS200, BCD436HP and BCD536HP are trademarks of their respective owner and are used here only to identify the hardware this software works with. Uniden's specifications are not included; the documentation paraphrases and cites them by page. Commands sent to a device change its state: use this software at your own risk.

## License

[MIT](LICENSE).
