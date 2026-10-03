# `MSI` — Read current menu structure

Returns the current menu as XML: title, type, current value, items and input constraints.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | documented |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05 |
| Effect (worst form) | read-only |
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

### `MSI` (main)

Effect: **read-only**

Reply: `MSI,<XML>, followed by MSI XML`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Notes

- RC2 docs: Select/input/location/error menu shapes; preserve unknown attributes and ordered children. See menus.md.
- pitfalls: MSI omits items the screen shows: top menu skips index 8 (Analyze); Settings skips 6 and 9
- pitfalls: Listings are truncated without saying so: a layout editor of 50 areas listed 20, a 147-colour picker 26, Customize none, a favorites-list menu omitted Review Avoids (SDS150)
- pitfalls: The menu sheet is missing from V0.01
- interactions: While scanning or in replay MSI returns MenuType="TypeError" (footer only); with a popup up it is empty
- interactions: Select Service screen: MSI has no items; `MSV,1` sets Selected without moving the cursor; two `KEY,E` presses toggle a row
- interactions: Toggle items re-show the same level with the value flipped
- open: Is a truncated listing a fixed first N or a window that slides with the cursor? [WEB github/readmes/albeebe_radiocli_research_oddities.md]

## Sources

- RC2 p.10
- RC2 p.35
- X36 p.3 (command list)
- RC2 p.10
- RC200 p.33
- RADIO 2026-09-29 fw 1.23.15 (sds100-observed.json#MSI)
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- WEB github/readmes/albeebe_radiocli_research_oddities.md
