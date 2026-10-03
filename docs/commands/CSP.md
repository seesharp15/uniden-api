# `CSP` — Get/Set Custom Search Settings

Get/Set Custom Search Settings.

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

### `CSP,[SRCH_INDEX]` (form1)

Effect: **reversible**. Requires: program-mode

Reply: `CSP,[NAME],[LIMIT_L],...,[THRESHOLD]`

### `CSP,[SRCH_INDEX],[NAME],[LIMIT_L],[LIMIT_H],[STP],[MOD],[ATT],[DLY],[SKP],[HLD],[LOUT],[C-CH],[APCO],[THRESHOLD]` (form2)

Effect: **reversible**. Requires: program-mode

Reply: `CSP,OK`

## Notes

- BCD396T category: Custom Search Settings; program mode only

## Sources

- BCD396T p.32
