# `PST` — Push status: an STS-shaped display dump

Returns a status display dump in the shape of STS; despite the P prefix it has not been seen to stream.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | conflicting |
| Effect (worst form) | read-only |
| Reply classes seen | `data`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | 17-char form bitfield, 17 text/style pairs, a 12-field tail; new since 1.03.01 |
| SDS150 | ◔ reported |  | radiocli: byte-identical to GST, nothing streamed in 5 s |

## Forms

### `PST` (get)

Effect: **read-only**

Reply: `PST,<form-bits>,<17 text/style pairs>,<12 tail fields>`

- The form bitfield marks the large-font lines; the tail is exposed as reserved fields, as STS is.
- The comma form PST, answers PST,ERR.

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-29 | SDS100 1.23.15 | `PST` | `PST,00001010100000000,<17 text/style pairs>,1,OFF,3,,,,,,,,,` | An STS-shaped display dump; the 12-field tail begins 1,OFF,3. Whether it pushes frames unprompted is untested. (RESEARCH sources/sds100-observed.json) |

## Errata

- Local reading: a push twin of STS, untested as a push. radiocli: byte-for-byte identical to GST with no streaming. The SDS100 12-field tail is STS-shaped, not GST-shaped.

## Notes

- To settle the push question: send PST, keep reading without sending, then change something on the radio.

## Sources

- RESEARCH undocumented-commands.md
- RADIO 2026-09-29 fw 1.23.15 (sds100-observed.json#PST)
- WEB github/readmes/albeebe_radiocli_research_protocol.md
