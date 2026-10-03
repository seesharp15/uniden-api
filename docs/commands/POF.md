# `POF` — Power off

Turns the radio off after acknowledging; nothing turns it back on over the wire.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | conflicting |
| Documented in | RC2 2.00, BCD396T 7.13 |
| Effect (worst form) | hazardous |
| Hazard | power-cycle-to-exit |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply classes seen | `CMD,OK` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  | On the V2.00 cover [RC2 p.1]; never sent to the owner's radio (local deny list). In 2021 ProScan's author said no protocol command powered the scanner off [WEB radioreference-forums/missing-feature-proscan-439950-p1.html] |
| SDS150 | ◔ reported |  | Sent blind during radiocli's first sweep on 1.00.37 (a line-based reader had desynchronised); the radio powered off and stayed off until the button was pressed. Skipped and blacklisted in every later run [WEB radiocli protocol.md] |
| SDS200 | ◐ documented |  | [RC2 p.12]; no capture in the sources |
| BCD436HP | × absent |  | Not in the X36 1.05 command list [X36 p.3]; later x36 firmware untested |
| BCD536HP | × absent |  | Not in the X36 1.05 command list [X36 p.3]; later x36 firmware untested |

## Forms

### `POF` (off)

Effect: **hazardous**

Reply: `POF,OK`

- Treat POF,OK as final: close the port and expect the USB device to vanish; the serial link does not work while the radio is off (inferred from the forum account) [WEB radioreference-forums/missing-feature-proscan-439950-p1.html].
- A disconnect before the acknowledgement leaves the outcome unknown.

## History

- **BCD396T 2004**: POF, answering POF,OK; the scanner accepted no command afterwards [BCD396T p.11].
- **RC2 1.03**: Added to the SDS spec on 2024-12-04 (history line Append POF/GCS command); that document is not in hand [RC2 p.2].
- **RC2 2.00**: Printed as command no. 31: POF then POF,OK, direction labelled Device [RC2 pp.3, 12]. Absent from V0.01, V1.02 and the x36 list [RC001 p.3] [RC200 p.3] [X36 p.3].

## Timing

- Not measured; never sent to the owner's radio.

## Errata

- ProScan's author wrote in 2021 that no protocol command powers the scanner off and that MSM is the nearest thing; spec 1.03 (2024) added POF, and an SDS150 on 1.00.37 obeys it [WEB radioreference-forums/missing-feature-proscan-439950-p1.html] [RC2 p.2] [WEB radiocli protocol.md]. Which SDS100 or SDS200 firmware first honoured it is unknown.
- No NG or ERR case is printed [RC2 p.12].

## Notes

- The one observation of POF acting is radiocli's SDS150: sent by accident during a sweep, it powered the radio off, and it stayed off until somebody pressed the button [WEB radiocli protocol.md].
- The only exit is a hand on the Power key; no command powers the radio on, because the power switch is handled by the radio's own circuit [WEB radioreference-forums/missing-feature-proscan-439950-p1.html].
- Whether POF saves state like a front-panel power-off (controlled shutdown, save to the card, then release the power latch) is untested; a forum account describes that sequence for the front panel, and Mark's guide says to power off before unplugging USB so the card write completes [WEB radioreference-forums/missing-feature-proscan-439950-p1.html] [MARKS SDS_100_200#usb cable].
- MSM is the nearest alternative: it reboots into mass storage and the serial port disappears; recovery is ejecting the volume and a power cycle [RESEARCH rosetta.md#msm].
- Other clients: radiocli blacklists POF and PRG in sweeps, having learnt that a three-letter name with no arguments can act [WEB radiocli protocol.md].

## Sources

- RC2 p.1
- RC2 p.2
- RC2 p.3
- RC2 p.12
- RC200 p.3 (command list, POF absent)
- RC001 p.3 (command list, POF absent)
- X36 p.3 (command list, POF absent)
- BCD396T p.11
- RESEARCH legacy/bcd396t.md
- WEB radioreference-forums/missing-feature-proscan-439950-p1.html
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- MARKS SDS_100_200#usb cable
