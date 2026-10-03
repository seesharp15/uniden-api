---
layout: home
hero:
  name: uniden-api
  text: The Uniden scanner remote protocol
  tagline: A specification built from measurements, a TypeScript library, an SDS100 emulator and the knowledge base behind them. For the SDS100, SDS150, SDS200, BCD436HP and BCD536HP.
  actions:
    - theme: brand
      text: Protocol
      link: /protocol
    - theme: alt
      text: Command specification
      link: /commands/
    - theme: alt
      text: Models
      link: /models/
features:
  - title: Every claim marked
    details: Measured on a radio, documented by Uniden, reported by a third party, inferred, or conflicting. Each one cites its source.
  - title: One data package
    details: Commands, menu trees, XML dictionaries, enumerations and scan-state rules in JSON; the documentation, the library and the emulator are generated from it.
  - title: A radio in software
    details: The SDS100 emulator answers the protocol with the real parser's quirks and the measured timings, for test frameworks and demos.
---

## What this is

uniden-api is an unofficial, open-source TypeScript library for driving Uniden's HomePatrol-family scanners over their serial remote-command protocol. It runs in the browser through Web Serial or in Node. It ships a software emulator of the SDS100 and the protocol itself as data.

This site is the knowledge base behind it. It covers what is known about these radios, organized by topic, with a page per model and a generated page for every command.

::: info How it is known
Each claim ends with a mark and its source. ● measured on the owner's radio (model, firmware, date) · ◐ documented by Uniden (document and page) · ◔ reported by a third party who tested it · ? inferred, untested · ≠ sources conflict (each side cited). The source keys are explained on [Sources](./sources.md).
:::

The facts come from Uniden's published specifications and manuals, from measurements on a real SDS100, and from other people's tested work. Where they disagree, the [Errata](./errata.md) page says so and shows the evidence.

## Where to start

| If you want to | Read |
|---|---|
| Talk to a radio for the first time | [Protocol](./protocol.md), then [Operating the radio](./operating.md) |
| Look up one command | [Command specification](./commands/index.md) |
| Know what the radio is doing right now | [State and display](./state-and-display.md) |
| Drive menus, lists and quick keys | [Lists and menus](./lists-and-menus.md) |
| Run analysis modes or the waterfall | [Analysis and streams](./analysis-and-streams.md) |
| Read or write the SD card | [Files and the card](./files-and-card.md) |
| Know what differs between radios | [Models](./models/index.md) |
| Avoid the commands that lock or reboot a radio | [Hidden and debug](./hidden-and-debug.md) |
| Check where a fact came from | [Sources](./sources.md) |

## The five entry points

The package has five entry points. Each is usable on its own.

| Entry point | Runs in | Holds |
|---|---|---|
| `uniden-api` | Browser, Node, worker | The port interface, framing, connection, typed commands, scan state, display model, routines, the HTTP handler table and the errors. No runtime dependencies and no Node built-ins. |
| `uniden-api/web` | Browser | Web Serial helpers: support detection, a port request filtered to Uniden's USB vendor id, reuse of a granted port, error messages fit for users. |
| `uniden-api/node` | Node | The `serialport` adapter, a TCP adapter, the HTTP server and the command-line tool. |
| `uniden-api/emulator` | Browser, Node | The SDS100 emulator: it answers the protocol byte for byte, with working menus, injectable clocks and recorded scenarios. |
| `uniden-api/data` | Anywhere, also as plain JSON | Every command with its syntax, validation, effect class and model matrix; value ranges and menu trees per model; the glyph map; the scan-state rules; the enumerations. |

The command pages, the menu trees and the model tables on this site are built from the same data the library uses. See [Sources](./sources.md#the-data-package) for the files.

## The rules the library follows

Each rule answers something the radios do. The reasons are on the pages linked.

- **One process owns the port.** On macOS a serial device can be opened twice. The second process silently takes bytes meant for the first, so replies go missing while the link still looks connected. ● [RADIO 2026-09-28 fw 1.23.15] The Node adapter refuses a device another process holds. See [Protocol](./protocol.md#one-owner-per-port).
- **OK is not proof.** The SDS100 checks only how many fields a command has. It answers OK to values it cannot use, such as a volume of 99 on a radio whose range is 0 to 15. ● [RADIO 2026-09-29 fw 1.23.15] The library validates every argument against the data before sending, and reads the state back where it matters.
- **Never send more than the radio can hold.** The SDS100 receive buffer is 256 bytes including the closing carriage return. One byte more gets no reply and leaves the link unusable until it is reopened. ● [RADIO 2026-09-29 fw 1.23.15] The library refuses a longer request before it reaches the wire.
- **A timeout leaves the outcome unknown.** Replies carry no transaction id, so a late reply cannot be told from the answer to the next request. ● [RADIO 2026-09-28 fw 1.23.15] By default a timeout closes the connection and reports the outcome as unknown. A request that is known to be slow, such as loading a large scan list, can choose to abandon its reply instead. Nothing is retried automatically.
- **Display text is not UTF-8.** The radio draws icons with control bytes and bytes above 127 from its own font. ◐ [FONT pp.2-6] ● [RADIO 2026-09-29 fw 1.23.15] Frames are decoded as Latin-1, byte for byte, and the glyph bytes are kept for the display model. See [State and display](./state-and-display.md#the-glyph-map).
- **Every command carries its effect class.** Read-only, reversible, changes a setting, destructive, or hazardous. A connection can be opened read-only. The hazardous commands, those that drop the port, need a power cycle or reboot the radio, are refused unless the caller opts in. See [Hidden and debug](./hidden-and-debug.md).

## Status

The library is pre-release; the first tagged release will be announced in the changelog. The knowledge base is current to October 2026. Measurements were made on one SDS100 running main-CPU firmware 1.23.15. Other models rest on Uniden's documents and on reports from people who tested them, and each model page says which.

## Disclaimer

This is an unofficial, independent project. It is not affiliated with, endorsed by or sponsored by Uniden. Uniden, Bearcat, HomePatrol, Sentinel, SDS100, SDS150, SDS200, BCD436HP and BCD536HP are trademarks of their owners. They are used here only to identify the hardware this software works with.

Uniden's specifications are not included. These pages paraphrase them and cite them by page. Commands sent to a scanner change its state, and some can lock it until it is power-cycled. Use this software at your own risk.
