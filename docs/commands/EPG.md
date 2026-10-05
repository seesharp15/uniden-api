# `EPG` — Exit program mode (absent on the SDS)

The family's program-mode exit. The SDS100 and SDS150 answer bare ERR to it in and out of program mode, so a power cycle is the only way out of PRG.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | measured |
| Documented in | BCD396T 7.13 |
| Effect (worst form) | read-only |
| Reply classes seen | `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | × absent | 1.23.15 | bare ERR to the no-field and one-field forms in the 2026-09-28 walk, in and out of program mode |
| SDS150 | ◔ reported |  | radiocli: bare ERR from normal and program mode, so it is genuinely absent |
| BCD436HP | ◔ reported |  | existed; a problem with the remote EPG was fixed in x36 firmware 1.10.02 |
| BCD536HP | ◔ reported |  | existed; a problem with the remote EPG was fixed in x36 firmware 1.10.02 |
| HP-1 | ◐ documented |  | the HomePatrol tab layer has RMT EPG (HP1 p.7) |

## Forms

### `EPG` (main)

Effect: **read-only**

Reply: `EPG,OK`

Reply: `ERR`

- On the SDS it only ever answers bare ERR.

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `EPG` | `ERR` | No family-style exit from program mode. (RESEARCH sources/sds100-observed.json) |

## Notes

- Because EPG does nothing on the SDS, PRG can only be left by a power cycle.
- Measured 2026-10-04: in program mode a bare EPG once got no reply and left the radio answering nothing (MDL, GSI timed out) until a power cycle. Leave program mode with MSM instead.

## Sources

- BCD396T p.15
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#EPG)
- RESEARCH legacy/bcd396t.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB uniden-info/BCD436HPFirmwareUpdate.html
- RADIO 2026-10-04 fw 1.23.15 (owner's SDS100, program-mode session through RadioFreq's console)
