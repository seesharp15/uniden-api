# `DIR` — Directory listing of the SD card (refused outside program mode)

Lists a path on the SD card as an XML DirInfo document; a program-mode file command in Uniden's 2015 x36 plan. The SDS100 and SDS150 answer NG outside program mode.

| | |
|---|---|
| Protocol | remote |
| Status | preliminary |
| Confidence | inferred |
| Documented in | PLAN017 0.17 |
| Effect (worst form) | read-only |
| Reply classes seen | `xml`, `CMD,NG` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | NG on 1.03.01 and 1.23.15; untested inside program mode |
| SDS150 | ◔ reported |  | radiocli: DIR,NG, the first command seen refusing with NG rather than ERR |
| BCD436HP | ◐ documented |  | PLAN017; marked Delete; absent from V1.05 |
| BCD536HP | ◐ documented |  | PLAN017; marked Delete; absent from V1.05 |

## Forms

### `DIR,<path>` (main)

Effect: **read-only**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `path` | path | required | up to 260 characters, e.g. /BCDx36HP/... |

Reply: `DIR,<XML>` (XML document DirInfo)

Reply: `DIR,NG`

- Reply is an XML DirInfo with DIR and FILE elements carrying Name, Date and Size (PLAN017 p.10).
- On the SDS it answers NG outside program mode; NG means invalid at this time.

## History

- **RC Plan v0.17 (2015)**: Planned for the BCDx36HP and marked 'Delete' in the plan's index; absent from every published spec.

## Notes

- Behind PRG, which has no working exit on the SDS but a power cycle.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH rosetta.md#dir
- PLAN017 p.10
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH sources/rbn-sieve-fw10301.json
- RESEARCH hub/notes/web-serial-and-hidden.md
