# `cdc` — audio codec status dump

Dumps the audio codec's state in 11 lines with no prefix and no OK.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | measured |
| Effect (worst form) | read-only |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◔ reported |  | answered on fw 1.03.01 (rbn's sieve, 2018) |

## Forms

### `cdc` (main)

Effect: **read-only**

## Notes

- rbn: lower case
- pitfalls: The last line runs two values together ('level=2Mute Req'), apparently a dropped CR and digit
- interactions: The codec sits on I2C ('IIC')
- reported by the owner (2026-10-01): cdc: audio parameters
- reported by the owner: Lower case. Upper-case CDC answered bare ERR in the walk. Reply format not recorded.

## Sources

- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RADIO 2026-10-01 fw 1.23.15 (sds100-observed.json#cdc)
- RESEARCH sources/owner-notes-2026-10-01.json
- WEB radioreference-forums/sds100-protocol-docs-373083-p2.html
