# `MNU` — Open a menu

Opens a menu directly at one of 14 entry points, some for a given object Index.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | measured |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05 |
| Effect (worst form) | reversible |
| Reply classes seen | `CMD,OK` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 |  |
| SDS150 | ◐ documented |  |  |
| SDS200 | ◐ documented |  |  |
| BCD436HP | ◐ documented |  | X36 1.05 |
| BCD536HP | ◐ documented |  | X36 1.05 |

## Forms

### `MNU,<menu_id>,<index>` (main)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `menu_id` | string | required |  |
| `index` | index | required |  |

Reply: `MNU,OK`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `MNU,NOPE` | `MNU,OK` | Unknown menu name accepted. (RESEARCH sources/sds100-observed.json) |

## Notes

- RC2 docs: See menus.md for all 14 menu IDs. Unused index is emitted as an empty field; this is an interpretation of the dash in the source table.
- pitfalls: `MNU,NOPE` → `MNU,OK`
- pitfalls: A bare `MNU` opens the menu tree (SDS150 sweep)
- interactions: No entry point for Analyze, Discovery, Waterfall, Display Options or Location in any version

## Sources

- RC2 p.9
- X36 p.3 (command list)
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#MNU)
- WEB github/readmes/albeebe_radiocli_research_protocol.md
