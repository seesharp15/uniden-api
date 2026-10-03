# `SQL` — Read/write squelch

Reads or sets the squelch level.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | conflicting |
| Documented in | RC2 2.00, BCD396T 7.13 |
| Effect (worst form) | setting |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  | answered on fw 1.03.01 (rbn's sieve, 2018); 0-15 |
| SDS150 | ◐ documented |  | 0-15 |
| SDS200 | ◐ documented |  | 0-19 |
| BCD436HP | · unknown |  | not in X36 1.05 (2017); later x36 firmware untested |
| BCD536HP | · unknown |  | not in X36 1.05 (2017); later x36 firmware untested |

## Forms

### `SQL` (get)

Effect: **read-only**

Reply: `SQL,<level>`

### `SQL,<level>` (set)

Effect: **setting**

| Field | Shape | | Meaning |
|---|---|---|---|
| `level` | int | required |  |

Reply: `SQL`

## History

- **SDS spec V2.00**: Introduced (first documented in RC2).

## Errata

- Set acknowledgement: bare `SQL` in the spec and on the SDS150; the SDS100 answers `VOL,OK` for VOL and likely `SQL,OK` (unverified).

## Notes

- RC2 docs: SDS100/SDS150 0-15; SDS200 0-19. Setter acknowledgement is a bare SQL line. Source incorrectly calls this Volume Level.
- rbn: Not in V0.01; documented by V2.00.
- BCD396T: 0 open, 1-14, 15 closed.
- pitfalls: The field is mislabelled 'Volume Level' in V2.00
- interactions: Median 2.1 ms; works in program mode
- firmware: V2.00 only (shaded, no history line); active on 1.03.01
- BCD396T category: Squelch Level Settings

## Sources

- RC2 p.13
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- BCD396T p.35
- RC2 p.2
- RESEARCH sources/rbn-sieve-fw10301.json
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
