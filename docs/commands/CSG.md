# `CSG` — Get/Set Custom Search Group

Get/Set Custom Search Group.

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

### `CSG` (get)

Effect: **read-only**. Requires: program-mode

Reply: `CSG,##########`

### `CSG,##########` (form2)

Effect: **reversible**. Requires: program-mode

Reply: `CSG,OK`

## Notes

- BCD396T: Note the inversion: 0 valid, 1 invalid.
- BCD396T category: Custom Search Settings; program mode only

## Sources

- BCD396T p.32
