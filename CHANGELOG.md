# Changelog

All notable changes to this package are recorded here. Versions are semantic. Every
breaking change is named under **Breaking** in its release.

## v0.1.0 (2026-10-17)

The first release, published on npm as `uniden-api` and tagged on GitHub (`npm install github:seesharp15/uniden-api#v0.1.0`).

- Conformance suite (`npm run conformance`, `test/conformance`, in CI): every command record with a
  measurement on hardware is driven through the library against the emulator and held to what the radio
  was measured to do; 32 of 39 are checked, 7 are listed as not emulated with the reason, and the run prints
  the measured behaviors the emulator does not model yet. A new measured record with no entry fails the suite.
- Fault injection: `FaultyPort` wraps any port and drops bytes, delays replies, or pushes bytes the client
  never asked for; the suite covers a lost terminator (fail closed, no retry), a byte lost inside an XML
  reply (that request fails, the link stays), slow replies with and without abandon, a stray frame, an
  unsolicited ScannerInfo document, a bare ERR ahead of the reply, a mode changed behind the client's back,
  and the 256-byte buffer.
- Recorded sessions: `RecordingPort` captures every line sent and every byte answered; `SessionPort` replays
  a session and refuses the first line that departs from it. `fixtures/sessions/sds100-first-session.json`
  (26 exchanges, synthetic, from the emulator on a frozen clock) is proved equal to a fresh recording, and
  every session under `fixtures/sessions/` is replayed through the library byte for byte.
  `scripts/record-hardware-session.ts` records the same session from a radio on `UNIDEN_API_PORT`, in the
  same format, and keeps it only once it has replayed with no departure. The session script sets the volume
  to the value it read, so it changes nothing on a radio.
- The emulator's `ESN` reply is all zeros in the suffix as well as the serial: the suffix is part of the
  number a radio shows, and nothing captured from one is in this repository.
- Emulator, from the measurements: `SVC` answers `SVC,ERR` inside a menu and `ERR` in program mode; `LCR`
  answers `ERR` and the quick-key reads `NG` in program mode; `GLG` with an argument answers `GLG,ERR`; `PST`'s
  reply carries its own name; switching a favorites list now silences the radio for `listLoadMs` (the knob
  was declared and never set).
- CI (`.github/workflows/ci.yml`): `npm run check`, the conformance suite and a build on every pull request
  and push to `main`.
- The publish check no longer takes a `yyyyMMddHHmmss` timestamp for a serial number.
- The release script bumps the version and regenerates the OpenAPI document before the check, so the released
  tree is the checked one.
- README rewritten for an engineer who has never seen a scanner: the protocol, the command data model, the
  emulator and what it reproduces byte for byte, the deny list and read-only mode, and running with no
  hardware.

### Before the tag

- Repository scaffolding: entry points, strict TypeScript, ESLint, Vitest, the publish check,
  the release script, the VitePress site.
- Core: Latin-1 framing with the 256-byte guard, XML assembly across reads, the HomePatrol
  tab layer with its checksum; the connection (one request in flight, fail-closed timeouts
  with per-request abandon, transactions, frame listeners, GLT page joining, read-only mode
  and the deny list through an injected classifier); snapshot and scan-state fold by the rules
  in the data package; the STS/GST display parser; the typed `Scanner`; the routines (holds,
  resume scanning, monitor lists through the load silence, reconcile, On/Off rows); analysis
  sessions; the HTTP route table and its OpenAPI document.
- Web: Web Serial helpers (request, remember, reconnect, local-service detection).
- Node: the serial port with the holder check, the TCP port, the HTTP server with SSE and
  `/openapi.json`, the CLI (`ports`, `identify`, `serve`, `crawl`, `emulate`), the read-only
  menu crawler.
- Emulator: the SDS100 as a model (scenario, menu engine over the data tree, byte-exact
  STS/GSI/MSI/GLT renderers, the parser's quirks, the measured timings on injectable clocks),
  a `RadioPort`, the TCP bridge, the scenario recorder.
- Data: 225 command records across four protocols, three menu trees, seven model records,
  five XML dictionaries, enumerations, the glyph map, the scan-state rules with their
  hardware-anchored vectors; the generated command specification pages.
- Docs: ten topic pages, eight model pages, the library pages; every claim marked and sourced.
- Python: a typed client generated from the OpenAPI document.
- Emulator: the audio feed (AUF STS, INFO, DATA with ACK, NAK and CAN) over recordings of each call
  made while it is on, as the SDS100 makes them (8 kHz 16-bit WAV, LIST INFO naming system, department,
  channel and list, a unid chunk), from `callAudio` or silence; PSI pushes GSI's document every interval
  until PSI,0; PWF answers OK; Mute is Unmute while a call is heard.
- Not yet: the card package (in progress), the hardware conformance report.
