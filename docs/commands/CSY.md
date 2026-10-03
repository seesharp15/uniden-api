# `CSY` — Create System

Create System.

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

### `CSY,[SYS_TYPE]` (main)

Effect: **reversible**. Requires: program-mode

Reply: `CSY,[SYS_INDEX]`

## Notes

- BCD396T: SYS_TYPE CNV, M82S, M82P, M92, MV2, MU2, M81S, M81P, MP25, EDN, EDW, EDS, LTR. Returns -1 when out of memory.
- BCD396T category: Scan Settings; program mode only

## Sources

- BCD396T p.19
