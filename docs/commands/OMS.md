# `OMS` — Get/Set Opening Message

Get/Set Opening Message.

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

### `OMS` (get)

Effect: **read-only**. Requires: program-mode

Reply: `OMS,[L1_CHAR],[L2_CHAR],[L3_CHAR],[L4_CHAR]`

### `OMS,[L1_CHAR],[L2_CHAR],[L3_CHAR],[L4_CHAR]` (form2)

Effect: **reversible**. Requires: program-mode

Reply: `OMS,OK`

## Notes

- BCD396T: Lines max 16 chars; all spaces restores the default message.
- BCD396T category: System Setting; program mode only

## Sources

- BCD396T p.17
