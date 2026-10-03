# `TFQ` — Get/Set Trunk Frequency Info

Get/Set Trunk Frequency Info.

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

### `TFQ,[CHN_INDEX]` (form1)

Effect: **reversible**. Requires: program-mode

Reply: `TFQ,[FRQ],[LCN],[LOUT],[REV_INDEX],[FWD_INDEX],[SYS_INDEX],[GRP_INDEX]`

### `TFQ,[CHN_INDEX],[FRQ],[LCN],[LOUT]` (form2)

Effect: **reversible**. Requires: program-mode

Reply: `TFQ,OK`

## Notes

- BCD396T: LCN is ignored for Motorola and EDACS SCAT.
- BCD396T category: Scan Settings; program mode only

## Sources

- BCD396T p.23
