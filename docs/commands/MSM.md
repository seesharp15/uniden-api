# `MSM` — Mass storage mode: reboots the radio

Switches the radio from Serial Port to USB Mass Storage over the wire; the serial port disappears and the card mounts. On the BCDx36HP, MSM,nnn stays in mass storage for nnn seconds then reboots to serial.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | measured |
| Effect (worst form) | hazardous |
| Hazard | reboots |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply classes seen | `CMD,OK` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | confirmed on 1.03.01 and 1.23.15; the bare and comma forms both reboot |
| SDS150 | ◔ reported |  | radiocli: MSM,OK then the port disappears and the card mounts; one-way until a power cycle |
| BCD436HP | ● measured | 1.28.15 | MSM exists on 1.28.15 (the owner, 2026-10-06): MSM,nnn stays in Mass Storage for nnn seconds, then reboots to Serial |
| BCD536HP | ◐ documented |  | added in firmware 1.15.00 as MSM,nnn (Uniden staff) |

## Forms

### `MSM` (main)

Effect: **hazardous**

Reply: `MSM,OK`

- Answers OK, then a few seconds later the serial link drops and the card mounts as USB storage.

### `MSM,<seconds>` (timed)

Effect: **hazardous**

| Field | Shape | | Meaning |
|---|---|---|---|
| `seconds` | int | required | mass storage for this many seconds, then the radio reboots by itself (measured on the SDS100, 2026-10-04; documented on the x36); 1 or more (0 does not reboot) |

Reply: `(none: the link drops; MSM,2 and MSM,5 timed out)`

- Measured 2026-10-04 on the SDS100 (1.23.15): the radio goes to Mass Storage, reboots by itself after about the given seconds, and comes back in Serial mode without anyone choosing at the radio. MSM,1 reboots at once: the clean way out of program mode.
- The serial link is gone for those seconds and the reboot, so a client sees the request time out (MSM,2 and MSM,5 did): send it without waiting for a reply, then reconnect.
- MSM,0 did not give the self-reboot (owner, 2026-10-04: it 'doesn't seem to work'); its reply was not recorded. Use 1 or more.

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `MSM,` | `MSM,OK` | The comma form also rebooted into mass storage. (RESEARCH sources/sds100-observed.json) |

## Notes

- The nearest thing to a remote power-off before the documented POF; recover by ejecting the volume and power cycling.
- Measured 2026-10-04 on the SDS100 (1.23.15): sent in program mode (after PRG) it answers MSM,OK and leaves program mode, the way out that EPG is not; the radio goes to Mass Storage; ending the USB connection there makes it reboot, and it is reconnected in Serial mode afterwards.
- Measured 2026-10-04 (owner): MSM,<seconds> reboots the radio by itself after that many seconds, so PRG, the file reads (DIR, FPR, FRX), then MSM,<seconds> read the card over serial with nobody at the radio.
- Measured 2026-10-04 (owner): MSM,1 is the way out of program mode: Mass Storage for a moment, then a reboot straight back to Serial mode.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#MSM)
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB uniden-info/BCD536HPFirmwareUpdate.html
- WEB radioreference-forums/bcd536-remote-command-msm-371007-p1.html
- RADIO 2026-10-04 fw 1.23.15 (owner's SDS100, program-mode session through RadioFreq's console)
- RADIO 2026-10-04 fw 1.23.15 (owner's SDS100: MSM,<seconds> self-reboots)
