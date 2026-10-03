# `FPR` — File prepare reception: open a card file and return its size

File prepare reception: opens a file on the SD card to be read out and returns its size; FRX then sends it. A program-mode file command in Uniden's 2015 x36 plan. The SDS answers NG outside program mode.

| | |
|---|---|
| Protocol | remote |
| Status | preliminary |
| Confidence | inferred |
| Documented in | PLAN017 0.17 |
| Effect (worst form) | read-only |
| Reply classes seen | `CMD,OK`, `CMD,ERR`, `CMD,NG` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | NG on 1.03.01 and 1.23.15; untested inside program mode |
| SDS150 | ◔ reported |  | radiocli: FPR,NG |
| BCD436HP | ◐ documented |  | PLAN017; marked Delete; absent from V1.05 |
| BCD536HP | ◐ documented |  | PLAN017; marked Delete; absent from V1.05 |

## Forms

### `FPR,<path>` (main)

Effect: **read-only**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `path` | path | required | up to 260 characters |

Reply: `FPR,OK,<size>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `size` | int | required | file size in bytes |

Reply: `FPR,ERR,0001`

Reply: `FPR,NG`

- Prepares the file that a following FRX reads out; it does not itself transfer data.

## History

- **RC Plan v0.17 (2015)**: Planned for the BCDx36HP and marked 'Delete' in the plan's index; absent from every published spec.

## Notes

- Pairs with FRX (read a file out) and FTX (write a file in), all behind program mode.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH rosetta.md#fpr
- PLAN017 p.9
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH sources/rbn-sieve-fw10301.json
- RESEARCH hub/notes/web-serial-and-hidden.md
