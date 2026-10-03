# `RBW` — Unknown; gone by 1.23.15

Active on firmware 1.03.01 and absent by 1.23.15; its purpose was never established.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | reported |
| Effect (worst form) | read-only |
| Reply classes seen | `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◔ reported |  | answered on 1.03.01 (rbn's sieve); bare ERR on 1.23.15 |

## Forms

### `RBW` (main)

Effect: **read-only**

Reply: `(answered on 1.03.01; bare ERR on 1.23.15)`

## Notes

- Disappeared together with SDR, consistent with the band scope giving way to the waterfall; the name may be Raw/Band Width, untested.

## Sources

- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH sources/rbn-sieve-fw10301.json
- RESEARCH rosetta.md#rbw
