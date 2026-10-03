# `BAV` — Get Battery Voltage

Get Battery Voltage.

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

### `BAV` (main)

Effect: **read-only**

Reply: `BAV,####`

## Notes

- BCD396T: A/D 0-1023; volts = 3.2 x #### x 2 / 1023. Marked as a test-mode command.
- BCD396T category: Test

## Sources

- BCD396T p.36
