# `SIN` — Get/Set System Info

Get/Set System Info.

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

### `SIN,[INDEX]` (form1)

Effect: **reversible**. Requires: program-mode

Reply: `SIN,[SYS_TYPE],[NAME],[QUICK_KEY],[HLD],[LOUT],[DLY],[SKP],[MOD],[ATT],[APCO],[THRESHOLD],[REV_INDEX],[FWD_INDEX],[CHN_GRP_HEAD],[CHN_GRP_TAIL],[SEQ_NO]`

### `SIN,[INDEX],[NAME],[QUICK_KEY],[HLD],[LOUT],[DLY],[SKP],[MOD],[ATT],[APCO],[THRESHOLD]` (form2)

Effect: **reversible**. Requires: program-mode

Reply: `SIN,OK`

## Notes

- BCD396T: QUICK_KEY 1-100 or . for none; HLD 0-255; APCO AUTO/MAN/DFLT; THRESHOLD 0-63; SEQ_NO 1-400. Fields that do not apply to the system type are returned empty and ignored on set.
- BCD396T category: Scan Settings; program mode only

## Sources

- BCD396T p.20
