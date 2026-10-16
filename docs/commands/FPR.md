# `FPR` — File prepare reception: open a card file and return its size

File prepare reception: opens a file on the SD card to be read out and answers FPR,OK,<size>; FRX then sends it. Measured on the SDS100 (1.23.15) inside program mode; outside it the SDS answers NG.

| | |
|---|---|
| Protocol | remote |
| Status | preliminary |
| Confidence | measured |
| Documented in | PLAN017 0.17 |
| Effect (worst form) | read-only |
| Reply classes seen | `CMD,OK`, `CMD,ERR`, `CMD,NG` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | FPR,/BCDx36HP/scanner.inf answered FPR,OK,117 inside program mode (2026-10-04), the size DIR lists; NG outside it |
| SDS150 | ◔ reported |  | radiocli: FPR,NG |
| BCD436HP | × absent | 1.28.15 | Answers NG (no program mode to enter), measured 2026-10-06 |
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
- Measured: FPR,<path> answers FPR,OK,<size>, the size in decimal bytes, equal to the Size DIR lists for the file.

## History

- **RC Plan v0.17 (2015)**: Planned for the BCDx36HP and marked 'Delete' in the plan's index; absent from every published spec.

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-10-06 | BCD436HP 1.28.15 | `FPR,/BCDx36HP/scanner.inf` | `NG` | No program mode on the x36. (RESEARCH uniden_rosettastone tools/filexfer/FINDINGS.md) |
| 2026-10-06 | SDS100 1.23.15 | `FPR of a file that does not exist` | `no reply (10 s timeout)` | Not an error reply: list the folder first. (RESEARCH uniden_rosettastone tools/filexfer/FINDINGS.md) |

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
- RADIO 2026-10-04 fw 1.23.15 (owner's SDS100, inside program mode (after PRG), through RadioFreq's console)
