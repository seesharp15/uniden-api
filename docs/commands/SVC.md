# `SVC` — Read/write service filters

Reads or sets the scan flag of all 37 preset and 10 custom service types in one line.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | conflicting |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05 |
| Effect (worst form) | setting |
| Reply classes seen | `CMD,ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 |  |
| SDS150 | ◐ documented |  |  |
| SDS200 | ◐ documented |  |  |
| BCD436HP | ◐ documented |  | X36 1.05 |
| BCD536HP | ◐ documented |  | X36 1.05 |

## Forms

### `SVC` (get)

Effect: **read-only**

Reply: `SVC,<PST1>,...,<PST37>,<CST1>,...,<CST10>`

### `SVC,<PST1>,...,<PST37>,<CST1>,...,<CST10>` (set)

Effect: **setting**

| Field | Shape | | Meaning |
|---|---|---|---|
| `PST1` | string | required |  |
| `PST37` | string | required |  |
| `CST1` | string | required |  |
| `CST10` | string | required |  |

Reply: `SVC,OK`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Errata

- On the SDS150 the SVC flags (on at positions 0, 1, 3, 8, 24, 28, 37) disagreed with what the radio's menu displayed; unresolved.

## Notes

- RC2 docs: Exactly 47 flags: 0 off, 1 on. Preserve reserved/non slots. p.36 labels custom ST1-ST10 whereas command grammar says CST1-CST10.
- pitfalls: SVC answers SVC,ERR inside any menu, including Select Service; fine while scanning
- pitfalls: In program mode SVC → ERR
- pitfalls: Wire order is not the menu's alphabetical order
- interactions: Median round trip 3.4 ms

## Sources

- RC2 p.7
- RC2 p.8
- RC2 p.36
- X36 p.3 (command list)
- RC2 p.7
- RADIO 2026-09-29 fw 1.23.15 (sds100-observed.json#SVC)
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#PRG)
- WEB github/readmes/albeebe_radiocli_research_protocol.md
