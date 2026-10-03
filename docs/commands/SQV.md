# `SQV` — Squelch value or voltage, probably

Recognised by the parser; its arguments and purpose are not established.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | inferred |
| Effect (worst form) | read-only |
| Reply classes seen | `CMD,ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers SQV,ERR to the no-field and one-field forms, so the parser knows it; arguments not established |
| SDS150 | ◔ reported |  | radiocli: refuses a bare call with ERR, so it exists and takes arguments |

## Forms

### `SQV` (main)

Effect: **read-only**

Reply: `SQV,ERR`

## Notes

- Guess: reads an analogue squelch value, since SQL sets the squelch level; compare with WIN (untested).
- Probe SQV with zero to three fields and read the state back after each.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH sources/rbn-sieve-fw10301.json
- RESEARCH rosetta.md#sqv
- WEB github/readmes/albeebe_radiocli_research_protocol.md
