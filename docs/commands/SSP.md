# `SSP` — Get/Set Service Search Settings

Get/Set Service Search Settings.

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

### `SSP,[SRCH_INDEX]` (form1)

Effect: **reversible**. Requires: program-mode

Reply: `SSP,[SRCH_INDEX],[DLY],[ATT],[HLD],[LOUT]`

### `SSP,[SRCH_INDEX],[DLY],[ATT],[HLD],[LOUT]` (form2)

Effect: **reversible**. Requires: program-mode

Reply: `SSP,OK`

## Notes

- BCD396T: 1 Public Safety, 2 News, 3 HAM, 4 Marine, 5 Railroad, 6 Air, 7 CB, 8 FRS/GMRS, 9 Racing, 10 TV, 11 FM, 12 Special.
- BCD396T category: Service Search Settings; program mode only

## Sources

- BCD396T p.31
