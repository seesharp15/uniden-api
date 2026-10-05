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
- Measured 2026-10-04 on the SDS100 (1.23.15) in program mode: RBS, RBS,0, RBS,1 and RBS,2 each answered a bare ERR, and RMT<TAB>RBS answered RMT<TAB>ERR<TAB>494. No reboot.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH sources/rbn-sieve-fw10301.json
- RESEARCH rosetta.md#rbs
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RADIO 2026-10-04 fw 1.23.15 (owner's SDS100, program-mode session through RadioFreq's console)
