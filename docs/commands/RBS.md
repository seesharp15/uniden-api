# `RBS` — Possibly reboot system; do not probe

Recognised by the parser; its arguments and purpose are not established.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | inferred |
| Effect (worst form) | read-only |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply classes seen | `CMD,ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers RBS,ERR to the no-field and one-field forms, so the parser knows it; arguments not established |
| SDS150 | ◔ reported |  | radiocli: refuses a bare call with ERR, so it exists and takes arguments |

## Forms

### `RBS` (main)

Effect: **read-only**

Reply: `RBS,ERR`

## Notes

- Guess: ReBoot System or Band Scope, both disruptive (untested).
- Kept on the deny list as a precaution: both readings would disrupt the radio.
- Do not probe for arguments; if it reboots, the effect cannot be undone over the wire.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH sources/rbn-sieve-fw10301.json
- RESEARCH rosetta.md#rbs
- WEB github/readmes/albeebe_radiocli_research_protocol.md
