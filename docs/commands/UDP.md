# `UDP` — Returns NOTHING; networking

Accepted with no reply at all on the SDS100 and SDS150; purpose unknown.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | inferred |
| Effect (worst form) | destructive |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply | none expected |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers on the owner's radio (2026-09-28 walk or later session); answered on fw 1.03.01 (rbn's sieve, 2018) |
| SDS150 | · unknown |  | Silent, like KAL and SUS |

## Forms

### `UDP` (main)

Effect: **destructive**

Reply: `(no reply at all)`

## Notes

- undocumented catalog: UDP is a protocol name rather than an ab… (224 characters; display dump reduced to its shape)
- pitfalls: The SDS100 has no network; the name invites a wrong conclusion
- No reply; meaning unknown.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH rosetta.md#udp
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB github/readmes/albeebe_radiocli_research_oddities.md
- RESEARCH sources/rbn-sieve-fw10301.json
