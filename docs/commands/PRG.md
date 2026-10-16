# `PRG` — Enter program mode

Enters program mode: the screen shows 'Remote Mode' / 'Keypad Lock' and the keypad locks. EPG does not leave it on the SDS; MSM (switch to Mass Storage) does, measured 2026-10-04, and so does a power cycle.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | measured |
| Documented in | BCD396T 7.13 |
| Effect (worst form) | hazardous |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply classes seen | `CMD,OK`, `CMD,NG`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | PRG,OK from scan mode, PRG,NG inside a menu; active on 1.03.01 and 1.23.15 |
| SDS150 | ◔ reported |  | radiocli: PRG,OK; Remote Mode screen; no working exit; power cycle leaves it clean |
| BCD436HP | × absent | 1.28.15 | No program mode: ERR in every form (PRG, PRG,, PRG,1, PRG<TAB>, lowercase prg, RMT<TAB>PRG answers RMT<TAB>ERR<TAB>494), measured 2026-10-06 |
| BCD536HP | ◔ reported |  | the remote EPG exit was fixed in x36 firmware 1.10.02, so PRG/EPG existed there |

## Forms

### `PRG` (main)

Effect: **hazardous**. Requires: scan-mode

Reply: `PRG,OK`

Reply: `PRG,NG`

- PRG,OK from scan mode; PRG,NG inside a menu, during direct entry or quick save.
- Locks the keypad; only POWER and Function keys work (BCD396T).
- Inside program mode on the SDS: VOL, SQL, DTM, URC and GLT,FL still answer; SVC and LCR answer ERR; FQK answers NG; DCH, CLR and RST answer bare ERR (gone, not gated).
- No working exit: EPG answers bare ERR; a power cycle is the only way out.

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `PRG` | `PRG,OK` | Enters program mode and locks the keypad. (RESEARCH sources/sds100-observed.json) |
| 2026-10-01 | SDS100 1.23.15 | `PRG (inside a menu)` | `PRG,NG` | Refused in a menu, exactly the BCD396T rule; NG means invalid at this time. (RESEARCH sources/sds100-observed.json) |
| 2026-09-28 | SDS100 1.23.15 | `EPG` | `ERR` | The family's exit does not work; power cycle to leave. (RESEARCH sources/sds100-observed.json) |
| 2026-10-06 | BCD436HP 1.28.15 | `PRG, PRG,, PRG,1, PRG,,ON, PRG<TAB>, prg, RMT<TAB>PRG` | `ERR (RMT<TAB>ERR<TAB>494 for the RMT form)` | The x36 card is reached only as Mass Storage. (RESEARCH uniden_rosettastone tools/filexfer/FINDINGS.md) |
| 2026-10-06 | SDS100 1.23.15 | `PRG` | `no reply within 10 s, yet DIR answered right after` | PRG can take over 10 s while the radio does enter program mode. Check with DIR before giving up; never send MSM unless program mode is confirmed (outside it MSM switches to Mass Storage). (RESEARCH uniden_rosettastone tools/filexfer/FINDINGS.md) |

## Notes

- Gates the file commands DIR, FPR, FRX and FTX, which answer NG outside it.
- Measured 2026-10-04 on the SDS100 (1.23.15): MSM leaves program mode; the radio goes to Mass Storage and is reconnected in Serial mode afterwards. The file commands DIR, FPR and FRX work inside program mode (NG outside it), so PRG, the file reads, then MSM read the card over serial without a power cycle.
- Measured 2026-10-04: inside program mode the HomePatrol layer is refused (RMT<TAB>EPG<TAB>481 and RMT<TAB>MODEL<TAB>630 both answer RMT<TAB>ERR<TAB>494), and a bare EPG once left the radio answering nothing (MDL, GSI timed out) until it was power cycled.
- The scanner-manager project keeps PRG and EPG on its never-send list, so it has not seen program mode or the file commands it opens.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- BCD396T p.15
- RESEARCH legacy/bcd396t.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH sources/rbn-sieve-fw10301.json
- WEB uniden-info/BCD436HPFirmwareUpdate.html
- RADIO 2026-10-04 fw 1.23.15 (owner's SDS100, inside program mode (after PRG), through RadioFreq's console)
- RADIO 2026-10-04 fw 1.23.15 (owner's SDS100, program-mode session through RadioFreq's console)
- WEB github/disturbedkh_scanner-manager_wiki/RE-Serial-Protocol.md (scanner-manager wiki (fetched 2026-10-04; SDS100 MAIN 1.26.01, SUB 1.03.15))
