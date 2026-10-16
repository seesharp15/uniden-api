# `FRX` — File receive: read a prepared file out of the radio

File receive: after FPR, bare FRX sends the prepared file's bytes exactly as on the card, with no header, then SUM=<hex> and CR. Measured on the SDS100 (1.23.15) inside program mode; outside it the SDS answers NG.

| | |
|---|---|
| Protocol | remote |
| Status | preliminary |
| Confidence | measured |
| Documented in | PLAN017 0.17 |
| Effect (worst form) | read-only |
| Reply classes seen | `binary`, `CMD,NG` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | after FPR on a 117-byte file, FRX sent the 117 bytes then SUM=1B4F inside program mode (2026-10-04); FRX, (empty argument) answered ERR; NG outside program mode |
| SDS150 | ◔ reported |  | radiocli: FRX,NG |
| BCD436HP | × absent | 1.28.15 | Answers NG (no program mode to enter), measured 2026-10-06 |
| BCD536HP | ◐ documented |  | PLAN017; marked Delete; absent from V1.05 |

## Forms

### `FRX` (main)

Effect: **read-only**. Requires: program-mode

Reply: `<the file's bytes, exactly FPR's size, no header>SUM=<hex>\r` (binary, undefined bytes)

Reply: `ERR`

Reply: `FRX,NG`

- Reads the file out; it does not write to the card. FPR must have opened the file first.
- Send it bare: FRX, with an empty argument answers ERR.
- The data carries the file's own CR and LF bytes, so a line reader splits it: read exactly FPR's size, then the SUM line.

## History

- **RC Plan v0.17 (2015)**: Planned for the BCDx36HP and marked 'Delete' in the plan's index; absent from every published spec.

## Errata

- The local catalog once read FRX as the card write and FTX as the read; the x36 plan reverses that: FTX writes to the card, FPR then FRX read out.
- Measured 2026-10-04: the reply has no FRX, prefix; the file's bytes start at once and SUM=<hex> follows them.

## Notes

- The harmless direction of the pair; FTX is the card write.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH rosetta.md#frx
- PLAN017 p.9
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH sources/rbn-sieve-fw10301.json
- RESEARCH hub/notes/web-serial-and-hidden.md
- RADIO 2026-10-04 fw 1.23.15 (owner's SDS100, inside program mode (after PRG), through RadioFreq's console)
