# `cdc` — Audio codec status dump (lower case)

Dumps the audio codec's state in eleven lines with no cdc prefix and no OK: speaker power and volume, PGA and mixer levels, mute status and a mute request value.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | measured |
| Effect (worst form) | read-only |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | owner capture, 2026-10-01; upper-case CDC answered bare ERR in the walk; also present on 1.03.01 (rbn) |

## Forms

### `cdc` (main)

Effect: **read-only**

Reply: `(11 lines: codec access error, speaker power and volume, PGA levels, ADCMIX/PCMMIX mute status and levels, mute request)`

- No prefix and no OK; the codec sits on I2C ('IIC').
- The last line runs two values together, apparently a dropped CR and digit.

## Notes

- Lower case; the upper-case spelling is not a command.

## Sources

- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RADIO 2026-10-01 fw 1.23.15 (sds100-observed.json#cdc)
- RESEARCH sources/owner-notes-2026-10-01.json
- WEB radioreference-forums/sds100-protocol-docs-373083-p2.html
