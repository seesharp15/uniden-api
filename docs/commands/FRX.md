# `FRX` — File receive, WRITES a file into the radio; refused

File receive: scanner sends the file chosen by FPR. Answers NG (exists, refused at this time) on the SDS100 and SDS150; Uniden's 2015 x36 plan documents it as a PRG-mode file command, marked Delete.

| | |
|---|---|
| Protocol | remote |
| Status | preliminary (seed record, not yet reviewed) |
| Confidence | conflicting |
| Documented in | PLAN017 0.17 |
| Effect (worst form) | hazardous |
| Hazard | writes-card |
| Deny list | yes: the library refuses it unless the caller opts in |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers on the owner's radio (2026-09-28 walk or later session); answered on fw 1.03.01 (rbn's sieve, 2018); NG on 1.03.01 and 1.23.15 |
| SDS150 | · unknown |  | NG |
| BCD436HP | · unknown |  | In plan v0.17 (2015-01-26), marked Delete; absent from V1.05 |
| BCD536HP | · unknown |  | In plan v0.17 (2015-01-26), marked Delete; absent from V1.05 |

## Forms

### `FRX` (main)

Effect: **hazardous**. Requires: program-mode

Reply: `FRX,NG`

## History

- **RC Plan v0.17 (2015)**: Planned for the BCDx36HP and marked 'Delete' in the plan's index; absent from every published spec.

## Errata

- Local hypothesis had FTX = read out, FRX = write in; the x36 plan says FTX writes to the scanner and FRX reads from it.

## Notes

- undocumented catalog: F+RX, the mirror of FTX. This is the direction that writes to the SD card. Do not probe blind. Refused together with DIR, FPR and FTX.
- pitfalls: The local catalog had FTX and FRX reversed until 2026-10-02; FTX writes to the radio
- pitfalls: Testing needs PRG, which has no exit but a power cycle (serial.prg)
- open: Untested in PRG mode on the SDS.
- File receive behind program mode (preliminary plan).

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH rosetta.md#frx
- WEB p.9
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH sources/rbn-sieve-fw10301.json
