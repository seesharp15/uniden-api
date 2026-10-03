# `LOI` — Lockout ID (TGID)

Lockout ID (TGID).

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

### `LOI,[SYS_INDEX],[TGID]` (main)

Effect: **reversible**. Requires: program-mode

Reply: `LOI,OK`

## Notes

- BCD396T category: Scan Settings; program mode only

## Sources

- BCD396T p.27
