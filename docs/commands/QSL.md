# `QSL` — Get/Set System Quick Lockout

Get/Set System Quick Lockout.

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

### `QSL` (get)

Effect: **read-only**. Requires: program-mode

Reply: `QSL,[PAGE0],...,[PAGE9]`

### `QSL,[PAGE0],...,[PAGE9]` (form2)

Effect: **reversible**. Requires: program-mode

Reply: `QSL,OK`

## Notes

- BCD396T: Each page is 10 digits for 10 quick keys: 0 unassigned, 1 on, 2 off. Cannot toggle a key with no system. SDS-era equivalent is FQK/SQK.
- BCD396T category: Scan Settings; program mode only

## Sources

- BCD396T p.18
