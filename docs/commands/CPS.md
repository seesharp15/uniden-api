# `CPS` — Copy System

Copy System.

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

### `CPS,[SYS_INDEX1],[NAME]` (main)

Effect: **reversible**. Requires: program-mode

Reply: `CPS,[SYS_INDEX2]`

## Notes

- BCD396T: Returns -1 when out of memory.
- BCD396T category: Scan Settings; program mode only

## Sources

- BCD396T p.20
