# `DLC` — A counter or flag, possibly download progress

Returns a single value, 0 at rest; its purpose is not established.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | inferred |
| Effect (worst form) | read-only |
| Reply classes seen | `data`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | DLC,0 at rest; active on 1.03.01 and 1.23.15 |
| SDS150 | ◔ reported |  | radiocli: DLC,0 while scanning, the first swept name to answer with data |

## Forms

### `DLC` (get)

Effect: **read-only**

Reply: `DLC,<n>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `n` | int | required |  |

- The comma form DLC, answers DLC,ERR.

## Notes

- The name suggests download complete or count; read it before and after a file command to see whether it moves. Untested.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH rosetta.md#dlc
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH sources/rbn-sieve-fw10301.json
