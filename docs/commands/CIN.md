# `CIN` — Get/Set Channel Info

Get/Set Channel Info.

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

### `CIN,[INDEX]` (form1)

Effect: **reversible**. Requires: program-mode

Reply: `CIN,[NAME],[FRQ],[MOD],[CTCSS/DCS],[TLOCK],[LOUT],[PRI],[ATT],[ALT],[ALTL],[REV_INDEX],[FWD_INDEX],[SYS_INDEX],[GRP_INDEX],`

### `CIN,[INDEX],[NAME],[FRQ],[MOD],[CTCSS/DCS],[TLOCK],[LOUT],[PRI],[ATT],[ALT],[ALTL]` (form2)

Effect: **reversible**. Requires: program-mode

Reply: `CIN,OK`

## Notes

- BCD396T: MOD AUTO/AM/FM/NFM/WFM; ALT 0 off or tone 1-9; ALTL 0 auto or 1-15.
- BCD396T category: Scan Settings; program mode only

## Sources

- BCD396T p.25
