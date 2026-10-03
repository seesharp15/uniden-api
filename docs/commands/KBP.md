# `KBP` — Get/Set Key Beep

Get/Set Key Beep.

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

### `KBP` (get)

Effect: **read-only**. Requires: program-mode

Reply: `KBP,[LEVEL]`

### `KBP,[LEVEL]` (form2)

Effect: **reversible**. Requires: program-mode

Reply: `KBP,OK`

## Notes

- BCD396T: LEVEL 0 auto, 1-15, 99 off.
- BCD396T category: System Setting; program mode only

## Sources

- BCD396T p.16
