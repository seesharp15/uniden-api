# `WXS` — Get/Set Weather Setting

Get/Set Weather Setting.

| | |
|---|---|
| Protocol | bcd396t |
| Status | legacy (seed record, not yet reviewed) |
| Confidence | documented |
| Documented in | BCD396T 7.13 |
| Effect (worst form) | reversible |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | × absent | 1.23.15 | bare ERR to the one- and two-field forms in the 2026-09-28 walk |

## Forms

### `WXS` (get)

Effect: **read-only**. Requires: program-mode

Reply: `WXS,[DLY],[ATT],[ALT_PRI]`

### `WXS,[DLY],[ATT],[ALT_PRI]` (form2)

Effect: **reversible**. Requires: program-mode

Reply: `WXS,OK`

## Notes

- BCD396T category: Weather Settings; program mode only

## Sources

- BCD396T p.33
