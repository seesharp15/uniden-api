# `RBS` — Possibly reboot system; do not probe

RBS is recognised by the parser but its purpose and argument list are unknown.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | inferred |
| Effect (worst form) | destructive |
| Deny list | yes: the library refuses it unless the caller opts in |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers on the owner's radio (2026-09-28 walk or later session); answered on fw 1.03.01 (rbn's sieve, 2018) |
| SDS150 | · unknown |  | also present |

## Forms

### `RBS` (main)

Effect: **destructive**

Reply: `RBS,ERR`

## Notes

- undocumented catalog: ReBoot System and … (214 characters; display dump reduced to its shape)
- interactions: Reading: Reboot system or band scope (guess, low); both disruptive, do not probe
- open: Probe RBS with zero to three fields and read state back (research/tools/probe_effect.py).

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH rosetta.md#rbs
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH sources/rbn-sieve-fw10301.json
