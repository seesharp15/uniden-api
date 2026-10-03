# `UDP` — Silent; purpose unknown

Accepted with no reply at all on the SDS100 and SDS150, with any argument; its purpose is not established.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | inferred |
| Effect (worst form) | read-only |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply | none expected |
| Reply classes seen | `none` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | no reply over USB; active on 1.03.01 and 1.23.15 |
| SDS150 | ◔ reported |  | radiocli: silent like KAL and SUS; arguments change nothing; likely for a model with networking |

## Forms

### `UDP` (main)

Effect: **read-only**

Reply: `(no reply at all)`

- UDP,0, UDP,1, UDP,ON and UDP,OFF all return nothing, like KAL.

## Notes

- The name invites a network reading, but the SDS100 has no network and the SDS150 has no WiFi attribute or card config; it may be a command for another model. Kept on the deny list because its effect cannot be read back.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH rosetta.md#udp
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB github/readmes/albeebe_radiocli_research_oddities.md
- RESEARCH sources/rbn-sieve-fw10301.json
