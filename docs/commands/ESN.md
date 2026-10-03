# `ESN` — Electronic serial number

Returns the radio's electronic serial number, a short suffix and a trailing flag field.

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
| SDS100 | ● measured | 1.23.15 | The Firmware Version screen shows the same serial with the suffix appended, so the suffix is part of the serial |
| SDS150 | ◔ reported |  | radiocli: matches the identity file on the card |

## Forms

### `ESN` (get)

Effect: **read-only**

Reply: `ESN,<esn>,<suffix>,<flag>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `esn` | string | required | the serial, masked here |
| `suffix` | string | required | a 3-digit code; 107 reported on rbn's 2018 radio |
| `flag` | int | required | trailing field; meaning unknown |

- Answers identically to the bare and comma forms.

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `ESN` | `ESN,<esn>,<suffix>,1` | Serial, a 3-digit suffix and a trailing 1; the suffix also appears on the Firmware Version screen. (RESEARCH sources/sds100-observed.json) |

## Notes

- Treat the value as personal data and never publish it.
- SUS discovery replies carry the ESN on networked models.
- The TST,1 test screen shows the serial without the suffix.
- The lower-case esn is a separate command with a shorter reply.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#ESN)
- RESEARCH sources/rbn-sieve-fw10301.json
- WEB github/readmes/albeebe_radiocli_research_protocol.md
