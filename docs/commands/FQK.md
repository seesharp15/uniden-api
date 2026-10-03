# `FQK` — Read/write favorites quick keys

Reads or sets the enable state of the 100 favorites-list quick keys.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | conflicting |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05 |
| Effect (worst form) | setting |
| Reply classes seen | `NG` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 |  |
| SDS150 | ◐ documented |  |  |
| SDS200 | ◐ documented |  |  |
| BCD436HP | ◐ documented |  | X36 1.05 |
| BCD536HP | ◐ documented |  | X36 1.05 |

## Forms

### `FQK` (get)

Effect: **read-only**

Reply: `FQK,<S0>,...,<S99>`

### `FQK,<S0>,...,<S99>` (set)

Effect: **setting**

| Field | Shape | | Meaning |
|---|---|---|---|
| `S0` | string | required |  |
| `S99` | string | required |  |

Reply: `FQK,OK`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Errata

- The spec documents FQK as a set; an observed FQK write did not toggle scan lists (session e152150c, 2026-09-28).

## Notes

- RC2 docs: 100 positions. Read: 0 absent, 1 disabled, 2 enabled. Write: 0 is ignored, 1 disables, 2 enables.
- pitfalls: Inside a menu FQK/SQK/DQK answer NG
- pitfalls: In program mode FQK answers NG
- pitfalls: A write cannot delete a quick key, only enable or disable it
- pitfalls: An FQK write did not toggle scan lists in one session; the menu path did
- pitfalls: Toggles made on the radio are not pushed; poll
- open: Is the FQK write ineffective, or does it act on quick keys while Select Lists to Monitor is a separate state?

## Sources

- RC2 p.6
- X36 p.3 (command list)
- RADIO 2026-09-29 fw 1.23.15 (sds100-observed.json#FQK)
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#PRG)
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p2.html
