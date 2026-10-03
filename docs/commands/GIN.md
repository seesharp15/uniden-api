# `GIN` — Get/Set Group Info

Get/Set Group Info.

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

### `GIN,[GRP_INDEX]` (form1)

Effect: **reversible**. Requires: program-mode

Reply: `GIN,[GRP_TYPE],[NAME],[QUICK_KEY],[LOUT],[REV_INDEX],[FWD_INDEX],[SYS_INDEX],[CHN_HEAD],[CHN_TAIL],[SEQ_NO]`

### `GIN,[GRP_INDEX],[NAME],[QUICK_KEY],[LOUT]` (form2)

Effect: **reversible**. Requires: program-mode

Reply: `GIN,OK`

## Notes

- BCD396T: GRP_TYPE C channel or T TGID; QUICK_KEY 1-9, 0 for 10, . for none.
- BCD396T category: Scan Settings; program mode only

## Sources

- BCD396T p.24
