# `CNT` — Get/Set LCD Contrast Settings

Get/Set LCD Contrast Settings.

| | |
|---|---|
| Protocol | bcd396t |
| Status | legacy (seed record, not yet reviewed) |
| Confidence | documented |
| Documented in | BCD396T 7.13 |
| Effect (worst form) | read-only |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | × absent | 1.23.15 | bare ERR to the one- and two-field forms in the 2026-09-28 walk |

## Forms

### `CNT` (main)

Effect: **read-only**. Requires: program-mode

Reply: `CNT,[CONTRAST]`

## Notes

- BCD396T: 1-15. Only the get form is printed.
- BCD396T category: LCD Contrast Setting; program mode only

## Sources

- BCD396T p.35
