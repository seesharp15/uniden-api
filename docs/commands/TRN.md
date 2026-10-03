# `TRN` — Get/Set Trunk Info

Get/Set Trunk Info.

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

### `TRN,[INDEX]` (form1)

Effect: **reversible**. Requires: program-mode

Reply: `TRN,[ID_SEARCH],...,[MFID],[TGID_GRP_HEAD],[TGID_GRP_TAIL],[ID_LOUT_GRP_HEAD],[ID_LOUT_GRP_TAIL]`

### `TRN,[INDEX],[ID_SEARCH],[S_BIT],[END_CODE],[AFS],[I-CALL],[C-CH],[EMG],[EMGL],[FMAP],[CTM_FMAP],[BASE1],[STEP1],[OFFSET1],[BASE2],[STEP2],[OFFSET2],[BASE3],[STEP3],[OFFSET3],[MFID]` (form2)

Effect: **reversible**. Requires: program-mode

Reply: `TRN,OK`

## Notes

- BCD396T: Motorola status bit and end code, EDACS … (215 characters; display dump reduced to its shape)
- BCD396T category: Scan Settings; program mode only

## Sources

- BCD396T p.21
