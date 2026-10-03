# `GLF` — Get Global Lockout Frequency

Get Global Lockout Frequency.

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

### `GLF` (main)

Effect: **read-only**. Requires: program-mode

Reply: `GLF,[FRQ]`

Reply: `GLF,-1`

## Notes

- BCD396T: Call repeatedly until -1.
- BCD396T category: Search / Close Call Settings; program mode only

## Sources

- BCD396T p.30
