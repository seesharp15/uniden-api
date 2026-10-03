# `SCO` — Get/Set Search/Close Call Settings

Get/Set Search/Close Call Settings.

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

### `SCO` (get)

Effect: **read-only**. Requires: program-mode

Reply: `SCO,[STP],...,[MAX_STORE]`

### `SCO,[STP],[MOD],[ATT],[DLY],[SKP],[CODE_SRCH],[BSC],[REP],[APCO],[THRESHOLD],[MAX_STORE]` (form2)

Effect: **reversible**. Requires: program-mode

Reply: `SCO,OK`

## Notes

- BCD396T: MAX_STORE 1-256. BSC is a 16-digit broadcast-screen bitmap.
- BCD396T category: Search / Close Call Settings; program mode only

## Sources

- BCD396T p.28
