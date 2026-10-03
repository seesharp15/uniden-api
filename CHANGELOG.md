# Changelog

All notable changes to this package are recorded here. Versions are semantic. Every
breaking change is named under **Breaking** in its release.

## Unreleased

- Repository scaffolding: entry points, strict TypeScript, ESLint, Vitest, publish check,
  release script.
- Core: Latin-1 framing with the 256-byte guard, XML assembly across reads, the HomePatrol
  tab layer with its checksum; the connection (one request in flight, fail-closed timeouts
  with per-request abandon, transactions, frame listeners, GLT page joining, read-only mode
  and the deny list through an injected classifier); snapshot and scan-state fold by the rules
  in the data package; the STS/GST display parser; the typed `Scanner`; the routines (holds,
  resume scanning, monitor lists through the load silence, reconcile, On/Off rows).
- Data: 137 seeded command records (unreviewed until the enrichment pass clears them), the
  interim scan-state rules and enumerations, and the generated command specification pages.
- Not yet: Web Serial helpers, the Node adapters and HTTP service, the emulator, the card
  package, the knowledge base site.
