# `UHC` — Unknown

UHC is recognised by the parser but its purpose and argument list are unknown.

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

### `UHC` (main)

Effect: **read-only**

Reply: `UHC,ERR`

## Notes

- undocumented catalog: No good theory. User Hold Channel and UHF Channel both fit the letters and neither is convincing. Recognised by the parser; needs arguments. Read only.
- interactions: Reading: No good theory
- open: Probe UHC with zero to three fields and read state back (research/tools/probe_effect.py).

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH rosetta.md#uhc
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH sources/rbn-sieve-fw10301.json
