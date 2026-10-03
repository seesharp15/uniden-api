# `SUS` — Search Uniden Scanner: network discovery

Network discovery: a controller broadcasts SUS,UNIDEN,SCANNER and networked scanners reply with model, name, ESN and IP. Silent over USB on the SDS100, which has no network.

| | |
|---|---|
| Protocol | remote |
| Status | preliminary |
| Confidence | reported |
| Documented in | PLAN017 0.17 |
| Effect (worst form) | read-only |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply | none expected |
| Reply classes seen | `data`, `none` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | no reply over USB; it is a UDP discovery broadcast and the SDS100 has no network |
| SDS150 | ◔ reported |  | radiocli: silent over USB, like KAL |
| SDS200 | ◔ reported |  | answers on the LAN; Uniden's remote head broadcasts it to 255.255.255.255:50536 and waits 5 s |

## Forms

### `SUS,UNIDEN,SCANNER` (discover)

Effect: **read-only**. Requires: network

Reply: `SUS,<model>,<name>,<esn>,<ip>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `model` | string | required |  |
| `name` | string | required | the ScannerName the user set, up to 32 bytes |
| `esn` | string | required | masked |
| `ip` | string | required |  |

Reply: `(no reply over USB)`

- Sent as a UDP broadcast to port 50536; replies arrive within about 5 seconds.
- Over USB on the SDS100 there is no reply at all.

## History

- **RC Plan v0.17 (2015)**: Documented as Search Uniden Scanner; marked 'Delete' in the plan's index.

## Errata

- The local catalog read SUS as 'possibly suspend, hostile'; the plan and Uniden's own client show it is network discovery. Over USB the silence is simply the absence of a network to reply on.

## Notes

- Kept on the deny list because over USB it returns nothing, so its effect cannot be read back.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- PLAN017 p.11
- RH536 RH-x36HP/SearchUnidenScanner.cs
- RESEARCH rosetta.md#sus
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH hub/notes/web-serial-and-hidden.md
