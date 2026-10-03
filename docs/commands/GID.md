# `GID` — Get Current Talkgroup ID Status

Get Current Talkgroup ID Status.

| | |
|---|---|
| Protocol | bcd396t |
| Status | legacy (seed record, not yet reviewed) |
| Confidence | documented |
| Documented in | BCD396T 7.13 |
| Effect (worst form) | read-only |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | × absent | 1.23.15 | bare ERR to the one- and two-field forms in the 2026-09-28 walk |

## Forms

### `GID` (main)

Effect: **read-only**

Reply: `GID,[SYS_TYPE],[TGID],[ID_SRCH_MODE],[NAME1],[NAME2],[NAME3]`

## Notes

- BCD396T: ID_SRCH_MODE 0 ID scan, 1 ID search. NAME1-3 are system, group and TGID alpha tags. After one read it returns ,,,,, until the next reception; also ,,,,, when no TGID is displayed.
- BCD396T category: Remote Control

## Sources

- BCD396T p.10
