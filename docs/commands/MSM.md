# `MSM` — Mass storage mode: REBOOTS the radio

Switches the radio from Serial Port to USB Mass Storage over the wire; the serial port disappears and the card mounts. On the BCDx36HP, `MSM,nnn` returns to serial after nnn seconds.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | inferred |
| Effect (worst form) | hazardous |
| Hazard | reboots |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply classes seen | `CMD,OK` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers on the owner's radio (2026-09-28 walk or later session); answered on fw 1.03.01 (rbn's sieve, 2018); Confirmed on 1.03.01 and 1.23.15 |
| SDS150 | · unknown |  | Confirmed; one-way until power cycle |
| BCD436HP | · unknown |  | Added in 1.15.00 with the timed form (Uniden staff) |
| BCD536HP | · unknown |  | Added in 1.15.00 with the timed form (Uniden staff) |

## Forms

### `MSM` (main)

Effect: **hazardous**

Reply: `MSM,OK`

## Notes

- undocumented catalog: CONFIRMED BY OBSERVATION, not inference:… (229 characters; display dump reduced to its shape)
- pitfalls: Recovery on the SDS: eject the volume and power cycle
- pitfalls: Whether `MSM,nnn` returns to serial on the SDS is untested
- interactions: The nearest thing to a remote power-off before POF
- open: Does `MSM,<seconds>` bring the SDS100 back to Serial Port mode by itself?
- Switches to USB mass storage; the serial link ends until the radio reboots to serial.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#MSM)
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB uniden-info/BCD536HPFirmwareUpdate.html
- WEB radioreference-forums/bcd536-remote-command-msm-371007-p1.html
