# `AIR` — Get/Set On-Air Clone Settings

Get/Set On-Air Clone Settings.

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

### `AIR` (get)

Effect: **read-only**. Requires: program-mode

Reply: `AIR,[FRQ],[MOD]`

### `AIR,[FRQ],[MOD]` (form2)

Effect: **reversible**. Requires: program-mode

Reply: `AIR,OK`

## Notes

- BCD396T category: On-Air Clone Settings; program mode only

## Sources

- BCD396T p.34
