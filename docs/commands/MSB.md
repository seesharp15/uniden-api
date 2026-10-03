# `MSB` — Move back/exit menus

Goes back one menu level, or leaves the menus.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | documented |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05 |
| Effect (worst form) | reversible |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 |  |
| SDS150 | ◐ documented |  |  |
| SDS200 | ◐ documented |  |  |
| BCD436HP | ◐ documented |  | X36 1.05 |
| BCD536HP | ◐ documented |  | X36 1.05 |

## Forms

### `MSB,<reserved>,<return_level>` (main)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `reserved` | string | required |  |
| `return_level` | int | required |  |

Reply: `MSB,OK`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Notes

- RC2 docs: Empty return_level backs up one level. RETURN_PREVOUS_MODE exits (the misspelling is required by the printed wire token). Reserved field defaults to empty.
- pitfalls: Send the misspelling; the radio accepts it
- pitfalls: MSB during a 'Press Any Key' screen drops out of the menu entirely
- pitfalls: Manual: Menu goes up a level; Avoid exits the menu entirely
- interactions: `MSB,,RETURN_PREVOUS_MODE` leaves the menu in 0.22-0.26 s

## Sources

- RC2 p.10
- X36 p.3 (command list)
- RADIO 2026-09-29 fw 1.23.15 (sds100-observed.json#MSB)
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- MAN p.31
