# `FTX` — File transmit: write a file to the SD card

File transmit: the controller writes a file to the scanner's SD card at a given path. A program-mode file command in Uniden's 2015 x36 plan. The SDS answers NG outside program mode.

| | |
|---|---|
| Protocol | remote |
| Status | preliminary |
| Confidence | conflicting |
| Documented in | PLAN017 0.17 |
| Effect (worst form) | hazardous |
| Hazard | writes-card |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply classes seen | `CMD,OK`, `CMD,ERR`, `CMD,NG` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | NG on 1.03.01 and 1.23.15; untested inside program mode |
| SDS150 | ◔ reported |  | radiocli: FTX,NG |
| BCD436HP | ◐ documented |  | PLAN017; marked Delete; absent from V1.05 |
| BCD536HP | ◐ documented |  | PLAN017; marked Delete; absent from V1.05 |

## Forms

### `FTX,<path>,<size>` (main)

Effect: **hazardous**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `path` | path | required | up to 260 characters |
| `size` | int | required | transfer size in bytes |

Reply: `FTX,OK`

Reply: `FTX,ERR,0001`

Reply: `FTX,ERR,0002`

Reply: `FTX,NG`

- Writes to the card; a bad write can corrupt the file system, so do not probe without a backup.
- After FTX,OK send the binary 100 ms later; the scanner sends a text SUM when done.

## History

- **RC Plan v0.17 (2015)**: Planned for the BCDx36HP and marked 'Delete' in the plan's index; absent from every published spec.

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-10-06 | SDS100 1.23.15 | `FTX to a file in a folder that does not exist (/BCDx36HP/rf-ftx-test/probe.txt, two levels down, at the root, backslash and relative forms)` | `ERR,0001` | FTX makes no folders: 0001 is no such folder (0002 is a full card). A control write into an existing folder in the same session wrote and read back intact. (RESEARCH uniden_rosettastone tools/filexfer/FINDINGS.md) |

## Errata

- The local catalog once read FTX as the harmless read-out; the x36 plan says FTX writes to the card and FRX reads from it.

## Notes

- Behind PRG, which has no working exit on the SDS but a power cycle.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH rosetta.md#ftx
- PLAN017 p.9
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH sources/rbn-sieve-fw10301.json
- RESEARCH hub/notes/web-serial-and-hidden.md
