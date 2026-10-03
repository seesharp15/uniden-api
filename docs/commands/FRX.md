# `FRX` — File receive: read a prepared file out of the radio

File receive: the scanner sends the file chosen by FPR to the controller as binary, then a text SUM. A program-mode file command in Uniden's 2015 x36 plan. The SDS answers NG outside program mode.

| | |
|---|---|
| Protocol | remote |
| Status | preliminary |
| Confidence | conflicting |
| Documented in | PLAN017 0.17 |
| Effect (worst form) | read-only |
| Reply classes seen | `binary`, `CMD,NG` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | NG on 1.03.01 and 1.23.15; untested inside program mode |
| SDS150 | ◔ reported |  | radiocli: FRX,NG |
| BCD436HP | ◐ documented |  | PLAN017; marked Delete; absent from V1.05 |
| BCD536HP | ◐ documented |  | PLAN017; marked Delete; absent from V1.05 |

## Forms

### `FRX` (main)

Effect: **read-only**. Requires: program-mode

Reply: `<binary file>, then SUM=<hex>` (binary, undefined bytes)

Reply: `FRX,NG`

- Reads the file out; it does not write to the card. FPR must have opened the file first.
- The scanner sends a text SUM when the transfer completes.

## History

- **RC Plan v0.17 (2015)**: Planned for the BCDx36HP and marked 'Delete' in the plan's index; absent from every published spec.

## Errata

- The local catalog once read FRX as the card write and FTX as the read; the x36 plan reverses that: FTX writes to the card, FPR then FRX read out.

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
