# `POF` — Power off

Turns the radio off.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | conflicting |
| Documented in | RC2 2.00, BCD396T 7.13 |
| Effect (worst form) | hazardous |
| Hazard | reboots |
| Deny list | yes: the library refuses it unless the caller opts in |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  |  |
| SDS150 | ◐ documented |  |  |
| SDS200 | ◐ documented |  |  |
| BCD436HP | · unknown |  | not in X36 1.05 (2017); later x36 firmware untested |
| BCD536HP | · unknown |  | not in X36 1.05 (2017); later x36 firmware untested |

## Forms

### `POF` (main)

Effect: **hazardous**

Reply: `POF,OK`

## History

- **SDS spec V1.03**: Introduced (first documented in RC2).

## Errata

- ProScan's author (2021): no protocol command powers the scanner off; MSM is the nearest. Spec V1.03 (2024) adds POF. Whether SDS100 1.23.15 implements it is untested.

## Notes

- RC2 docs: Library waits for the documented acknowledgement and closes I/O. A disconnect before acknowledgement means the outcome is unknown.
- BCD396T: The scanner accepts no command afterwards.
- pitfalls: Nothing powers the radio back on over the wire; the serial link does not work while off
- pitfalls: Untested on the SDS100 (on the local deny list); radiocli did not send it
- firmware: Spec V1.03 (2024-12-04)
- open: Does POF exist on SDS100 1.23.15, … (209 characters; display dump reduced to its shape)
- Powers the radio off; there is no remote power-on.
- BCD396T category: Remote Control

## Sources

- RC2 p.12
- BCD396T p.11
- RC2 p.2
- RESEARCH legacy/bcd396t.md
- WEB radioreference-forums/missing-feature-proscan-439950-p1.html
- WEB github/readmes/albeebe_radiocli_research_protocol.md
