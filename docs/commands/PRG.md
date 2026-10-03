# `PRG` — Enter program mode

Enter program mode.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | measured |
| Documented in | BCD396T 7.13 |
| Effect (worst form) | hazardous |
| Hazard | power-cycle-to-exit |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply classes seen | `CMD,ERR`, `CMD,NG`, `CMD,OK`, `ERR`, `data`, `none` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers on the owner's radio (2026-09-28 walk or later session); answered on fw 1.03.01 (rbn's sieve, 2018) |

## Forms

### `PRG` (main)

Effect: **hazardous**

Reply: `PRG,OK`

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `PRG` | `PRG,OK` | PRG enters program mode. EPG, the BCD396T exit, answers bare ERR, and the catalog records a power cycle as the only way out. The BCD396T spec says program mode shows 'Remote Mode' / 'Keypad Lock' and leaves only POWER and Function keys working; not yet checked on the SDS100 screen. (RESEARCH sources/sds100-observed.json) |
| 2026-09-28 | SDS100 1.23.15 | `EPG` | `ERR` | PRG enters program mode. EPG, the BCD396T exit, answers bare ERR, and the catalog records a power cycle as the only way out. The BCD396T spec says program mode shows 'Remote Mode' / 'Keypad Lock' and leaves only POWER and Function keys working; not yet checked on the SDS100 screen. (RESEARCH sources/sds100-observed.json) |
| 2026-09-28 | SDS100 1.23.15 | `PRG` | `PRG,OK` | PRG enters program mode. EPG, the BCD396T exit, answers bare ERR, and the catalog records a power cycle as the only way out. The BCD396T spec says program mode shows 'Remote Mode' / 'Keypad Lock' and leaves only POWER and Function keys working; not yet checked on the SDS100 screen. (RESEARCH sources/sds100-observed.json) |

## Notes

- undocumented catalog: Documented in BCD996XT as program-mode e… (246 characters; display dump reduced to its shape)
- rbn: Screen shows 'Remote Mode' / 'Keypad Lock', exactly as the BCD396T spec describes.
- BCD396T: NG in Menu Mode, during Direct Entry or Quick Save. The display shows 'Remote Mode' on line 1 and 'Keypad Lock' on line 2; only the POWER and Function keys work.
- Program mode has no working exit on the SDS100; EPG answers bare ERR.
- BCD396T category: Programming Mode Control

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- BCD396T p.15
