# `CLR` — Clear All Memory

Clear All Memory.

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

### `CLR` (main)

Effect: **read-only**. Requires: program-mode

Reply: `CLR,OK`

## Notes

- BCD396T: Resets all memory to factory settings except the PC baud rate. About 10 s to execute. Destructive.
- BCD396T category: System Setting; program mode only

## Sources

- BCD396T p.16
