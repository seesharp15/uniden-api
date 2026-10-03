# `BBS` — Get/Set Broadcast Screen Band Settings

Get/Set Broadcast Screen Band Settings.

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

### `BBS,[INDEX]` (form1)

Effect: **reversible**. Requires: program-mode

Reply: `BBS,[LIMIT_L],[LIMIT_H]`

### `BBS,[INDEX],[LIMIT_L],[LIMIT_H]` (form2)

Effect: **reversible**. Requires: program-mode

Reply: `BBS,OK`

## Notes

- BCD396T: INDEX 1-9, 0 for 10; limits 250000-13000000 (25-1300 MHz).
- BCD396T category: Search / Close Call Settings; program mode only

## Sources

- BCD396T p.29
