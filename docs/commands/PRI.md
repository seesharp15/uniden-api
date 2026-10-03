# `PRI` — Get/Set Priority Mode

Get/Set Priority Mode.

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

### `PRI` (get)

Effect: **read-only**. Requires: program-mode

Reply: `PRI,#`

### `PRI,#` (form2)

Effect: **reversible**. Requires: program-mode

Reply: `PRI,OK`

## Notes

- BCD396T: 0 off, 1 on, 2 plus on.
- BCD396T category: System Setting; program mode only

## Sources

- BCD396T p.17
