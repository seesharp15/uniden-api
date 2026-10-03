# `SDR` — SDR demo screen (undocumented, gone)

On early SDS100 firmware, `sdr`/`SDR` showed a static 'SDR demo' waterfall picture; gone by 1.23.15.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | measured |
| Effect (worst form) | read-only |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◔ reported |  | answered on fw 1.03.01 (rbn's sieve, 2018); Uniden staff: 'just a demo mode' / 'Not even demo. It is a static image' |

## Forms

### `SDR` (main)

Effect: **read-only**

## Notes

- interactions: Other remote commands still worked on that screen; soft keys did not; a frequency argument did not move the centre
- interactions: Superseded by the paid Waterfall (2023)

## Sources

- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH sources/rbn-sieve-fw10301.json
- RESEARCH rosetta.md#sdr
- WEB radioreference-forums/sds100-protocol-docs-373083-p2.html
- WEB radioreference-forums/waterfall-what-am-i-missing-372410-p1.html
