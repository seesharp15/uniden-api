# `SDR` — SDR demo screen (gone by 1.23.15)

On early SDS100 firmware, sdr/SDR showed a static 'SDR demo' picture; Uniden staff called it a static image, not a working waterfall. Gone by 1.23.15.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | reported |
| Effect (worst form) | reversible |
| Reply classes seen | `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◔ reported |  | rbn's 1.03.01 sieve; UPMan: 'not even demo, it is a static image'; bare ERR on 1.23.15 |

## Forms

### `SDR` (main)

Effect: **reversible**

Reply: `(shows a static demo screen on early firmware)`

Reply: `ERR`

- Other remote commands still worked on that screen; the soft keys did not; a frequency argument did not move the centre.

## Notes

- Disappeared with RBW, consistent with the band scope giving way to the paid Waterfall (2023).

## Sources

- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH sources/rbn-sieve-fw10301.json
- RESEARCH rosetta.md#sdr
- WEB radioreference-forums/sds100-protocol-docs-373083-p2.html
- WEB radioreference-forums/waterfall-what-am-i-missing-372410-p1.html
