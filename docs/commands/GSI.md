# `GSI` — Read scanner information

Returns the ScannerInfo XML document describing everything the radio is doing now.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | documented |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05 |
| Effect (worst form) | read-only |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  |  |
| SDS150 | ◐ documented |  |  |
| SDS200 | ◐ documented |  |  |
| BCD436HP | ◐ documented |  | X36 1.05 |
| BCD536HP | ◐ documented |  | X36 1.05 |

## Forms

### `GSI` (main)

Effect: **read-only**

Reply: `GSI,<XML>, followed by ScannerInfo XML`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Notes

- RC2 docs: Bare GSI request and common XML wrapper … (218 characters; display dump reduced to its shape)
- pitfalls: Mode and V_Screen lists are incomplete: 'Trunk Scan Hold', 'Remote Mode', 'Audio Replay' occur
- pitfalls: No closing `</ScannerInfo>` is printed in the spec example; read until it arrives
- pitfalls: A command with a status bar can block GSI; PSI keeps sending
- interactions: Median 22.8 ms (SDS100); the SDS150 sustained 81 documents per second
- interactions: SDS200 projects poll GSI over UDP (every 1.5 s for stream titles)

## Sources

- RC2 p.7
- RC2 p.17
- RC2 p.18
- RC2 p.19
- RC2 p.20
- RC2 p.21
- RC2 p.22
- RC2 p.23
- RC2 p.24
- RC2 p.25
- RC2 p.26
- RC2 p.27
- X36 p.3 (command list)
- RC2 p.7
- RESEARCH ../NEXT.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
