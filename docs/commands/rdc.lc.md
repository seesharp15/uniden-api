# `rdc` — Receiver debug telemetry stream (lower case)

Starts a continuous receiver telemetry stream: target and current frequency, filter output, noise, LNA, D/A, modulation, IF shift, a squelch counter and signal/squelch flags. No stop is known short of a power cycle.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | measured |
| Effect (worst form) | hazardous |
| Hazard | streams-until-stopped |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | owner capture, 2026-10-01; also present on 1.03.01 (rbn), then a shorter line |

## Forms

### `rdc` (main)

Effect: **hazardous**

Reply: `rdc,OK then a continuous stream of: <target_freq>, <current_freq>, FIR2=, Noise=, Noise Ave=, LNA=, DA=a,b, Mod=, IFX=, sq_wp=, SP=, SC=, <counter>`

- Answers rdc,OK and then streams until the session is killed; nothing tried stopped it.
- Other commands still answer between stream lines.
- The 1.03.01 line had only the two frequencies, FIR2, Noise, DA and the counter; the rest were added since.

## Notes

- Untried stops: rdc again, rdc,0, or a power cycle.
- The LNA, Mod and IFX codes are unexplained.

## Sources

- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RADIO 2026-10-01 fw 1.23.15 (sds100-observed.json#rdc)
- RESEARCH undocumented-commands.md
- RESEARCH sources/rbn-sieve-fw10301.json
- RESEARCH captures/20261001-162436.txt.gz
