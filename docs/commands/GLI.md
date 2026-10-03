# `GLI` — Get Lockout TGID (for RVW L/O ID)

Get Lockout TGID (for RVW L/O ID).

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

### `GLI,[SYS_INDEX]` (main)

Effect: **reversible**. Requires: program-mode

Reply: `GLI,[TGID]`

Reply: `GLI,-1`

## Notes

- BCD396T: Call repeatedly until -1 to read every locked-out TGID.
- BCD396T category: Scan Settings; program mode only

## Sources

- BCD396T p.27
