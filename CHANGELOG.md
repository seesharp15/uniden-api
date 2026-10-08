# Changelog

All notable changes to this package are recorded here. Versions are semantic. Every
breaking change is named under **Breaking** in its release.

## Unreleased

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
- Not yet: the card package (in progress), the hardware conformance report, the tagged release.
