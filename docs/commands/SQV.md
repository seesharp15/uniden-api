# `SQV` — Squelch value or voltage, probably

SQV is recognised by the parser but its purpose and argument list are unknown.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | inferred |
| Effect (worst form) | read-only |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers on the owner's radio (2026-09-28 walk or later session); answered on fw 1.03.01 (rbn's sieve, 2018) |
| SDS150 | · unknown |  | also present |

## Forms

### `SQV` (main)

Effect: **read-only**

Reply: `SQV,ERR`

## Notes

- undocumented catalog: Documented SQL sets the squelch level; this would read the analogue value. Worth comparing against WIN. Recognised by the parser; needs arguments.
- interactions: Reading: Squelch value or voltage (guess, medium)
- open: Probe SQV with zero to three fields and read state back (research/tools/probe_effect.py).

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH rosetta.md#sqv
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH sources/rbn-sieve-fw10301.json
