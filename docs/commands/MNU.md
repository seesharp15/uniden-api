# `MNU` — Open a menu

Opens the menu tree directly at one of 14 entry points, some of them the menu of a given object Index.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | measured |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05 |
| Effect (worst form) | reversible |
| Reply classes seen | `CMD,OK` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | MNU,TOP and MNU,MONITOR_LIST used by the owner's tools; MNU,NOPE answers OK. |
| SDS150 | ◔ reported | 1.00.37 | A bare MNU opened the menu tree during radiocli's sweep. |
| SDS200 | ◐ documented |  | RC200 p.10; sdsctl records the form from the spec only (SDSCTL docs/advanced-protocol-research.md). |
| BCD436HP | ◐ documented |  | X36 p.10. |
| BCD536HP | ◐ documented |  | X36 p.10. |

## Forms

### `MNU,<menu_id>,<index>` (open)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `menu_id` | enum → enums.mnuIds | required |  |
| `index` | index | optional | The object's Index for SCAN_SYSTEM, SCAN_DEPARTMENT, SCAN_SITE, SCAN_CHANNEL, SRCH_RANGE and FTO_CHANNEL; printed as a dash for the others. The owner's library sends an empty field (MNU,TOP,); whether the radio also accepts MNU,TOP with no second field is untested [RC2 p.9]. |

Reply: `MNU,OK`

- OK is not confirmation: MNU,NOPE also answers MNU,OK. Read MSI afterwards and match the menu by its Name [RESEARCH sources/sds100-observed.json#MNU].
- Leave with MSB,,RETURN_PREVOUS_MODE; the radio stays in Menu tree otherwise, and FQK/SQK/DQK answer NG and SVC answers SVC,ERR while it does.

## History

- **X36 1.02**: 'Added description MNU' with MSI, MSV and MSB (p.2); x36 firmware 1.08.06 (2015-09) added menu navigation to the serial protocol. X36 1.05 lists the same 14 ids (p.10).
- **RC001 0.01**: Unchanged (pp.10-11).
- **RC2 2.00**: Unchanged (p.9).

## Timing

- MSI can still describe the previous level right after MNU or a key; wait until its Name matches the screen's title line [RF docs/live/sds100-behavior.md].

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `MNU,NOPE` | `MNU,OK` | Unknown menu id accepted; the parser checks only the field count. (RESEARCH sources/sds100-observed.json) |
| 2026-10-01 | SDS100 1.23.15 | `MNU,TOP, then MSI` | `MSI of the main menu: items Index 0-7 and 9-15 (Set Scan Selection, Manage Full Database, Manage Favorites, Set Your Location, Select Service Types, Srch/CloCall Opt, Search for..., Close Call, Discovery, Priority Scan, WX Operation, Tone-Out for..., Waterfall, Display Options, Settings); Index 8 (Analyze) hidden` | GSI reports Mode "Menu tree" and V_Screen menu_selection while open. (RESEARCH hub/catalog/serial.md) |
| 2026-09-29 | SDS100 1.23.15 | `MNU,MONITOR_LIST, then MSV on a list row` | `MSV answered only after the list loaded; a large list left GSI silent for a minute or two` | The owner's Scan lists tool drives this menu because GLT,FL shows only loaded lists. (RESEARCH ../NEXT.md) |

## Errata

- No version has an entry point for Analyze, Discovery, Waterfall, Display Options or Location [RC2 p.9; X36 p.10]; Analyze is also hidden from MSI by design, so those menus are reachable only by KEY presses checked against the screen [WEB uniden-info/BCDx36HP_MenuTreeSpecification_V1_07.pdf p.4].
- The spec prints a dash for an unused Index; whether the field may be omitted is not stated [RC2 p.9].

## Notes

- Entry ids and their index requirements are in enums.mnuIds.
- Menu positions can change between firmware versions; read MSI after opening rather than hard-coding item numbers.
- The service shares one physical menu state among all clients; a multi-step menu workflow needs one owner of the port.

## Sources

- RC2 p.9
- RC200 p.10
- RC001 p.10
- X36 p.10
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#MNU)
- RADIO 2026-10-01 fw 1.23.15 (top-menu MSI capture, cited in hub/catalog/serial.md#serial.mnu-top)
- RESEARCH ../NEXT.md
- RESEARCH hub/catalog/serial.md
- RF docs/live/sds100-behavior.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB uniden-info/BCDx36HP_MenuTreeSpecification_V1_07.pdf
- SDSCTL docs/advanced-protocol-research.md
