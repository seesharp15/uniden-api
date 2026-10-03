# uniden-api

An unofficial, open-source library for controlling Uniden HomePatrol-family scanners
(SDS100, SDS150, SDS200, BCD436HP, BCD536HP) over their serial remote-command protocol,
from the browser (Web Serial) or Node, plus a software emulator of the radio and the
protocol itself as data.

**Status: pre-release.** The repository is being built up from a private research
workshop; nothing here is usable yet. The first tagged release will say so in
[`CHANGELOG.md`](CHANGELOG.md).

## What is here

| Entry point | Runs in | Holds |
|---|---|---|
| `uniden-api` | browser, Node, worker | Port interface, framing, connection, typed commands, scan state, display model, routines, the HTTP handler table, errors. No runtime dependencies, no Node built-ins. |
| `uniden-api/web` | browser | Web Serial helpers: support detection, port request filtered to Uniden's vendor id, reuse of a granted port, user-fit error messages. |
| `uniden-api/node` | Node | `serialport` adapter, TCP adapter, the HTTP server and CLI (`serve`, `emulate`, `record`, `conform`). |
| `uniden-api/emulator` | browser, Node | The SDS100 emulator: a model of the radio that answers the protocol byte for byte, with working menus, injectable clocks and a scenario loader. |
| `uniden-api/data` | anywhere, also as JSON | Every command with its syntax, validation rules, effect class and model matrix; per-model value ranges and menu trees; the glyph map; the scan-state rules; enumerations. |

The knowledge base (protocol, commands, state and display, lists and menus, files and the
card, one page per model) lives in [`docs/`](docs/) and is generated from the same data.

## Installing

Releases are tagged commits that include the built JavaScript and type declarations, so
installing from GitHub needs no build step:

```sh
npm install github:seesharp15/uniden-api#v0.1.0
```

Requirements: Node 24 or newer for the Node entry point; a Chromium-based desktop browser
for Web Serial. ESM only.

## Rules this library follows

- **One process owns the port.** On macOS `/dev/cu.*` allows a second open that silently
  steals bytes. The Node adapter refuses a device another process holds.
- **OK is not proof.** The radio answers OK to arguments it does not understand. Every
  argument is validated before it is sent, and where it matters the state is read back.
- **A timeout leaves the outcome unknown.** There are no transaction ids. By default a
  timeout closes the connection and raises `CommandTimeout` with `outcome: "unknown"`; a
  request can opt to abandon its reply instead. Nothing is ever retried automatically.
- **Display text is not UTF-8.** Frames are decoded as Latin-1, byte for byte, and the
  radio's glyph bytes are kept.
- **Every command carries its effect class** (read-only, reversible, changes a setting,
  destructive, hazardous), and a connection can be opened read-only.

## Not affiliated with Uniden

This is an independent project. It is not affiliated with, endorsed by or sponsored by
Uniden. Uniden, HomePatrol, SDS100, SDS150, SDS200, BCD436HP and BCD536HP are trademarks
of their respective owner and are used here only to identify the hardware this software
works with. Uniden's specifications are not included; the documentation paraphrases and
cites them by page. Commands sent to a scanner change its state: use this software at your
own risk.

## License

[MIT](LICENSE).
