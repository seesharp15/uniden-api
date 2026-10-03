# `SIT` — Get System Index Tail

Get System Index Tail.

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

### `SIT` (main)

Effect: **read-only**. Requires: program-mode

Reply: `SIT,[SYS_INDEX]`

## Notes

- BCD396T: Last index of the stored system list.
- BCD396T category: Scan Settings; program mode only

## Sources

- BCD396T p.18
