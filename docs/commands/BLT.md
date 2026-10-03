# `BLT` — Get/Set Backlight

Get/Set Backlight.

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

### `BLT` (get)

Effect: **read-only**. Requires: program-mode

Reply: `BLT,##`

### `BLT,##` (form2)

Effect: **reversible**. Requires: program-mode

Reply: `BLT,OK`

## Notes

- BCD396T: IF infinite, 10 10 s, 30 30 s, KY keypress, SQ squelch.
- BCD396T category: System Setting; program mode only

## Sources

- BCD396T p.15
