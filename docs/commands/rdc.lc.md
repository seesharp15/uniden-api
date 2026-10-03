# `rdc` — receiver debug telemetry stream

Starts a continuous receiver telemetry stream: target and current frequency, filter output, noise, LNA, D/A, modulation, IFX, squelch counter and signal/squelch flags.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | measured |
| Effect (worst form) | hazardous |
| Hazard | streams-until-stopped |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◔ reported |  | answered on fw 1.03.01 (rbn's sieve, 2018) |

## Forms

### `rdc` (main)

Effect: **hazardous**

Reply: `04602750, 04602750,FIR2=20989, Noise=28318, DA=320,595, 4240854`

## Notes

- rbn: Lower case. Reads like receiver debug data: the frequency twice (460.2750 MHz), FIR2, Noise, DA values. The reply carries no rdc prefix.
- pitfalls: Nothing tried stopped it; the session was killed. Untried: `rdc` again, `rdc,0`, power cycle
- interactions: Field readings: 1st freq =… (442 characters; display dump reduced to its shape)
- interactions: 24,923 lines (3 MB) in one capture, about 370 lines/s if the counter is ms; other commands still answered (ERR) between lines
- open: How to stop the stream.
- open: Meaning of LNA, Mod and IFX codes.
- Starts a continuous receiver telemetry stream with no documented stop.

## Sources

- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RADIO 2026-10-01 fw 1.23.15 (sds100-observed.json#rdc)
- RESEARCH undocumented-commands.md
- RESEARCH sources/rbn-sieve-fw10301.json
- RESEARCH captures/20261001-162436.txt.gz
