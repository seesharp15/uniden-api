# `RMB` — Get Remains of Memory Block

Get Remains of Memory Block.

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

### `RMB` (main)

Effect: **read-only**. Requires: program-mode

Reply: `RMB,####`

## Notes

- BCD396T: Free blocks, 0-9999.
- BCD396T category: Scan Settings; program mode only

## Sources

- BCD396T p.28
