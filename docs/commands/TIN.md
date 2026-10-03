# `TIN` — Get/Set TGID Info

Get/Set TGID Info.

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

### `TIN,[INDEX]` (form1)

Effect: **reversible**. Requires: program-mode

Reply: `TIN,[NAME],[TGID],[LOUT],[PRI],[ALT],[ALTL],[REV_INDEX],[FWD_INDEX],[SYS_INDEX],[GRP_INDEX]`

### `TIN,[INDEX],[NAME],[TGID],[LOUT],[PRI],[ALT],[ALTL]` (form2)

Effect: **reversible**. Requires: program-mode

Reply: `TIN,OK`

## Notes

- BCD396T category: Scan Settings; program mode only

## Sources

- BCD396T p.26
