# Using uniden-api

The library is one TypeScript package with five entry points. Everything above the port is the same in a browser and in Node; only the port differs.

| Import | What it holds | Runs in |
|---|---|---|
| `uniden-api` | Framing, the connection, the `Scanner` command surface, state folding, routines, analysis sessions, the HTTP route table | Browser and Node |
| `uniden-api/web` | Web Serial: asking for a port, remembering it, reconnecting | Browser |
| `uniden-api/node` | A serial port (via the optional `serialport` package), a TCP port, the HTTP server, the CLI | Node |
| `uniden-api/emulator` | The [SDS100 emulator](./emulator.md) as a port | Browser and Node |
| `uniden-api/data` | The data package: commands, menu trees, XML dictionaries, enumerations, scan-state rules, glyphs | Anywhere |

Install from GitHub until the package is published:

```sh
npm install github:seesharp15/uniden-api
npm install serialport   # only for a real radio from Node
```

## The layers

Each layer knows only the one below it.

1. **Port.** A `RadioPort` is a pair of byte streams with `open` and `close`: Web Serial's `SerialPort`, the Node wrapper, a TCP socket, or the emulator. For tests, `ScriptedPort` answers from a handler, `FaultyPort` damages another port's inbound bytes on purpose, and `RecordingPort` and `SessionPort` capture and replay a session.
2. **Framing.** `encodeCommand` builds one line (`CMD,field,field\r`) and refuses anything over 256 bytes, the radio's buffer. `FrameDecoder` turns bytes into frames: a line, a multi-line XML reply, a binary reply, or a HomePatrol tab frame with its checksum verified.
3. **Connection.** One request at a time. A reply is matched by its command name; a timeout fails closed by default (the connection closes, because a late reply would answer the next command). A request can opt to be abandoned instead, and then its late reply is discarded if nothing else expects that name. `transaction(fn)` keeps a sequence of requests together.
4. **Commands.** `Scanner` wraps every known command as a method, checks the arguments against the data package, and refuses denied and hazardous commands unless asked. Read-only mode refuses every write.
5. **State.** `readSnapshot` turns a ScannerInfo document into a flat snapshot; `readScanState` folds the snapshot into one state (`scanning`, `holding`, `menu`, `popup` and so on) with the rules in the data package. The same rules drive the service and the browser bridge.
6. **Routines.** Multi-step work with confirmation: engage a hold and read it back, switch a favorites list and wait out the load, resume scanning from any screen.
7. **HTTP.** `createApi(scanner)` is a route table; `createHttpServer` in Node serves it with an SSE event stream and `/openapi.json`. The [Python client](./http.md) is generated from that document.
8. **Data.** Everything the other layers consult. Nothing in the library knows a command by name that the data package does not list.

## A first session

```ts
import { Connection, Scanner, classifierFrom, readScanState } from "uniden-api";
import { COMMANDS, ENUMS, MODEL_RECORDS, SCAN_RULES, SENTINELS } from "uniden-api/data";
import { NodeSerialPort } from "uniden-api/node";

const port = new NodeSerialPort("/dev/cu.usbmodem11101");
const connection = new Connection(port, { timeout: 3000, classifier: classifierFrom(COMMANDS) });
await connection.open();

const data = { commands: COMMANDS, enums: ENUMS, scanRules: SCAN_RULES, sentinels: SENTINELS, models: MODEL_RECORDS };
const scanner = new Scanner(connection, data);

console.log(await scanner.identity());           // { model: "SDS100", firmware: "Version 1.23.15" }
const state = await scanner.state();             // folded from GSI
console.log(state.state, state.system, state.channel);
await scanner.setLevel("VOL", 6);
console.log(await scanner.level("VOL"));         // read it back: OK is not proof
await connection.close();
```

In a browser, replace the port:

```ts
import { requestPort } from "uniden-api/web";
const port = await requestPort();   // filtered to Uniden's USB vendor id
```

## Rules the library enforces

- **OK is not confirmation.** The radio answers `OK` to any line with the right number of fields. Routines read the state back; your code should too.
- **Never retry.** A command that timed out may have run. The connection fails closed instead of guessing.
- **One owner per port.** On macOS a second process can open the same device and steal bytes. The Node port checks who holds the device before opening (`lsof`), and refuses by default.
- **Denied commands stay denied.** Program mode (`PRG`) has no exit but a power cycle; mass storage (`MSM`) ends the session; firmware and reset commands are not on offer. The data package marks them and `Scanner` refuses them unless `allowDenied` is set.
- **Latin-1 everywhere.** One byte, one code point. Display bytes are glyph codes, mapped by `glyphs.json`.

## The CLI

```sh
npx uniden-api ports                      # list candidate ports
npx uniden-api identify /dev/cu.usbmodem11101
npx uniden-api serve --port /dev/cu.usbmodem11101 --http-port 8000
npx uniden-api crawl --emulator           # dry-run the read-only menu crawler
npx uniden-api crawl --port /dev/cu.usbmodem11101 --out crawl.json
```

The crawler walks every menu level the data package marks safe, reads each with `MSI`, never chooses a value, compares what it saw with the tree, and proves the radio's settings unchanged by reading them before and after.
