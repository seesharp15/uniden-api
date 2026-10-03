# `GST` — Read display and waterfall state

Returns the STS screen followed by mute, the two LED colours, the waterfall/menu mode, the waterfall marker and band geometry, the display colour mode and the FFT area size.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | conflicting |
| Documented in | RC2 2.00, RC200 1.02 |
| Effect (worst form) | read-only |
| Reply classes seen | `data`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  | On the V1.02 cover (SDS100, SDS200) [RC200 p.1] and in V2.00 [RC2 pp.10-11]. No GST capture from an SDS100 is in the sources; whether LED1 and COLOR_MODE are filled on 1.23.15 is open |
| SDS150 | ◔ reported |  | Works on 1.00.37: a screen followed by fourteen trailing fields; COLOR_MODE tracks the global display mode; the undocumented PST and GS2 return the same fields [WEB radiocli protocol.md]. LED2 is defined only for this model [RC2 p.11] |
| SDS200 | ◐ documented |  | [RC200 p.11] [RC2 pp.10-11]; no capture in the sources |
| BCD436HP | × absent |  | Not in the X36 1.05 command list [X36 p.3]; later x36 firmware untested |
| BCD536HP | × absent |  | Not in the X36 1.05 command list [X36 p.3]; later x36 firmware untested |

## Forms

### `GST` (get)

Effect: **read-only**

Reply: `GST,<form>,<text1>,<style1>,...,<textN>,<styleN>,<mute>,<led1>,<led2>,<wfMode>,<freq>,<mod>,<mfPos>,<cf>,<lower>,<upper>,<colorMode>,<fftSize>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `form` | flags ×5,20 | required | DSP_FORM as in STS: one digit per line, 0 small font (30 characters), 1 large (24) [RC2 p.10] |
| `textN` | text | required | Lx_CHAR as in STS; all-space fields are sent empty and a comma becomes TAB [RC2 p.11] |
| `styleN` | string | required | Lx_MODE as in STS: space normal, * reverse, _ underline [RC2 p.11] |
| `mute` | string | required | MUTE: named but its values are not described in V1.02 or V2.00 [RC200 p.11] [RC2 p.11]; radiocli calls it the mute state [WEB radiocli protocol.md]; a 0/1 flag is likely but unseen (inferred) |
| `led1` | enum {0, 1, 2, 3, 4, 5, 6, 7} | required | LED1, the alert LED: 0 off, 1 blue, 2 red, 3 magenta, 4 green, 5 cyan, 6 yellow, 7 white [RC2 p.11]; RSV in V1.02 [RC200 p.11] |
| `led2` | enum {0, 1, 2, 3, 4, 5, 6, 7} | required | LED2, the battery-charge LED, same colour codes; SDS150 only [RC2 p.11]; RSV in V1.02 [RC200 p.11] |
| `wfMode` | enum {0, 1, 2} | required | WF_MODE: 0 normal (scan, search and other modes where the waterfall is not active), 1 waterfall, 2 menu or direct entry [RC2 p.11] |
| `freq` | string | required | FREQ, the mark frequency; format not stated [RC2 p.11] |
| `mod` | string | required | MOD, modulation [RC2 p.11] |
| `mfPos` | string | required | MF_POS, marker position; range not stated [RC2 p.11] |
| `cf` | string | required | CF, centre frequency; format not stated [RC2 p.11] |
| `lower` | string | required | LOWER frequency [RC2 p.11] |
| `upper` | string | required | UPPER frequency [RC2 p.11] |
| `colorMode` | enum {0, 1, 2} | required | COLOR_MODE: 0 colour, 1 black background, 2 white background [RC2 p.11]; tracks the global Set B/W or Color Mode menu on the SDS150 [WEB radiocli protocol.md]; RSV in V1.02 [RC200 p.11] |
| `fftSize` | enum {0, 1, 2, 3} | required | FFT_SIZE, the FFT area: 0 = 25 %, 1 = 50 %, 2 = 75 %, 3 = 100 % [RC2 p.11] |

- Takes no argument; GST and STS refuse an argument outright on the SDS150 [WEB radiocli protocol.md].

## History

- **RC200 1.02**: Added 2023-12-22 (history line Append GST command), titled Get scanner status (for WF); the tail is MUTE, RSV, RSV, WF_MODE, FREQ, MOD, MF_POS, CF, LOWER, UPPER, RSV, FFT_SIZE [RC2 p.2] [RC200 p.11].
- **RC2 2.00**: Titled (Supported Waterfall); names LED1, LED2 (SDS150 only) and COLOR_MODE in the former RSV slots and documents DSP_FORM and the line fields [RC2 pp.10-11].

## Timing

- Not measured on the owner's radio. STS, which carries the same screen part, had a median of 11.1 ms on SDS100 1.23.15 [RESEARCH ../NEXT.md].

## Errata

- V2.00 labels COLOR_MODE as a waterfall-display field [RC2 p.11]. On an SDS150 with the waterfall never opened it followed Menu, Display Options, Set B/W or Color Mode: Color Mode 0, Black w/White Text 1, White w/Black Text 2. It is the global display mode [WEB radiocli protocol.md] [WEB radiocli oddities.md].
- MUTE is named in both versions with no values [RC200 p.11] [RC2 p.11].
- WF_MODE 0 is explained as the state where SDS Link has no effective mode; SDS Link is defined nowhere in the specs, probably Uniden's name for the waterfall or remote-display app (inferred) [RC2 p.11].
- FREQ, CF, LOWER and UPPER have no stated format [RC2 p.11]; ScannerInfo's WaterfallBand uses xxxx.xxxxMHz, which may or may not apply here [RC2 p.23].
- No verbatim GST reply from any model is in the sources; the SDS150 report gives the trailing-field count (fourteen) and the COLOR_MODE values, not the raw line [WEB radiocli protocol.md].

## Notes

- The preferred screen read where it exists: one round trip gives text, styles, LEDs and display mode, so radiocli calls it strictly better than STS [WEB radiocli protocol.md].
- Parse the screen part exactly as STS: use the form string for the line count and widths, re-pad empty fields, and map bytes above 0x7F through the Font Data glyph table [RC2 p.11].
- COLOR_MODE is read-only over serial; changing it means walking the Display Options menu with keys, since MNU has no entry point for it [WEB radiocli protocol.md] [RC2 p.9].
- The undocumented GS2,<tag> returns the same fields with the caller's tag echoed first, and PST is byte-for-byte the same 29 fields on the SDS150; on the SDS100 PST's tail is STS-shaped instead [WEB radiocli protocol.md] [RADIO 2026-09-29].
- GSI's Property A_Led gives the alert LED colour as a word and Property Mute as Unmute/Mute, which are the cross-checks for LED1 and MUTE [RC2 p.19].

## Sources

- RC2 p.2
- RC2 p.10
- RC2 p.11
- RC200 p.1
- RC200 p.11
- RC200 p.12
- X36 p.3 (command list, GST absent)
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB github/readmes/albeebe_radiocli_research_oddities.md
- RESEARCH ../NEXT.md
