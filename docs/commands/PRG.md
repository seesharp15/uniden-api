# `PRG` — Enter program mode

Enters program mode: the screen shows 'Remote Mode' / 'Keypad Lock' and the keypad locks. There is no working exit on the SDS; a power cycle is the only way out.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | measured |
| Documented in | BCD396T 7.13 |
| Effect (worst form) | hazardous |
| Hazard | power-cycle-to-exit |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply classes seen | `CMD,OK`, `CMD,NG`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | PRG,OK from scan mode, PRG,NG inside a menu; active on 1.03.01 and 1.23.15 |
| SDS150 | ◔ reported |  | radiocli: PRG,OK; Remote Mode screen; no working exit; power cycle leaves it clean |
| BCD436HP | ◔ reported |  | the remote EPG exit was fixed in x36 firmware 1.10.02, so PRG/EPG existed there |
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

## Notes

- Gates the file commands DIR, FPR, FRX and FTX, which answer NG outside it.
- Measured 2026-10-04 on the SDS100 (1.23.15): inside program mode DIR, FPR and FRX work (they answer NG outside it), so PRG is how the card is read over serial; leaving still takes a power cycle.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- BCD396T p.15
- RESEARCH legacy/bcd396t.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH sources/rbn-sieve-fw10301.json
- WEB uniden-info/BCD436HPFirmwareUpdate.html
- RADIO 2026-10-04 fw 1.23.15 (owner's SDS100, inside program mode (after PRG), through RadioFreq's console)
