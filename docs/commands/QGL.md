# `QGL` — Get/Set Group Quick Lockout

Get/Set Group Quick Lockout.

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

### `QGL,[SYS_INDEX]` (form1)

Effect: **reversible**. Requires: program-mode

Reply: `QGL,##########`

### `QGL,[SYS_INDEX],##########` (form2)

Effect: **reversible**. Requires: program-mode

Reply: `QGL,OK`

## Notes

- BCD396T: Same 0/1/2 digits for the system's 10 group quick keys. SDS-era equivalent is DQK.
- BCD396T category: Scan Settings; program mode only

## Sources

- BCD396T p.19
