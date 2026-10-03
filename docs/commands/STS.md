# `STS` — Read display text and style

Returns the display as a font-form bitstring, one text line and one style string per screen line, then nine trailing status fields that the SDS specs mark reserved and Uniden's own client names.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | measured |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05, PLAN017 0.17, BCD396T 7.13 |
| Effect (worst form) | read-only |
| Reply classes seen | `data`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | 17 lines; every DSP_FORM bit predicted its field width (24 large, 30 small); 31 reads with glyph bytes and no frame error; median 11.1 ms [RESEARCH ../NEXT.md] |
| SDS150 | ◔ reported |  | radiocli decoded the nine tail fields against the x36 names and cross-checked them with GSI [WEB radiocli protocol.md] |
| SDS200 | ◐ documented |  | [RC2 pp.4-5]; the Font Data Specification that names the glyph bytes is the SDS200's [FONT] |
| BCD436HP | ◐ documented |  | Seven RSV then BK_COLOR, BK_DIMMER [X36 p.5]; Uniden's RH-536HP client polls STS to paint its virtual display [RH536 Form1.cs] |
| BCD536HP | ◐ documented |  | [X36 p.5] [RH536 Form1.cs] |

## Forms

### `STS` (get)

Effect: **read-only**

Reply: `STS,<form>,<text1>,<style1>,...,<textN>,<styleN>,<sql>,<mut>,<rsv>,<wat>,<led1>,<led2>,<sigLvl>,<bkColor>,<bkDimmer>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `form` | flags ×5,20 | required | DSP_FORM: one digit per screen line, 0 small font (30 characters), 1 large font (24 characters); its length N is the number of text/style pairs that follow [RC2 pp.4-5] |
| `textN` | text | required | Lx_CHAR: fixed 24 or 30 characters per the form bit; a line of all spaces is sent empty, and a comma in the text becomes TAB [RC2 pp.4-5, 11]. Bytes above 0x7F are single-byte glyph codes from the Font Data Specification, not UTF-8 [RC001 p.5] [FONT] |
| `styleN` | string | required | Lx_MODE: one character per text character; space normal, * reverse video, _ underline; an all-normal style is sent empty [RC2 pp.4-5, 11] |
| `sql` | int {0, 1} | required | Tail 1, SQL: squelch status, 0 closed / 1 open (status, not the level) [RH536 Form1.cs]; matched GSI on the SDS150 [WEB radiocli protocol.md]; BCD396T tail SQL [BCD396T p.12] |
| `mut` | int {0, 1} | required | Tail 2, MUT: mute status, 0 off / 1 on [RH536 Form1.cs]; read 1 while GSI said Mute on the SDS150 [WEB radiocli protocol.md] |
| `rsv` | int | required | Tail 3, RSV: reserved, always 0 per Uniden's client comment [RH536 Form1.cs]. radiocli read it as battery low from the BCD396T's BAT [WEB radiocli protocol.md]; see errata |
| `wat` | string | required | Tail 4, WAT: weather alert status, 0 no alert / 1 alert / otherwise the SAME code of the alert [RH536 Form1.cs]; BCD396T tail WAT [BCD396T p.12] |
| `led1` | string | required | Tail 5, LED_1: Close Call LED 0 off / 1 on per Uniden's client comment [RH536 Form1.cs]; empty in the V2.00 example and on the SDS150 [RC2 p.5] [WEB radiocli protocol.md] |
| `led2` | string | required | Tail 6, LED_2: alert LED 0 off / 1 on per Uniden's client comment [RH536 Form1.cs]; empty in the V2.00 example and on the SDS150 [RC2 p.5] [WEB radiocli protocol.md] |
| `sigLvl` | int 0–5 | required | Tail 7, SIG_LVL: signal level 0-5 [RH536 Form1.cs]; matched GSI Sig on the SDS150 [WEB radiocli protocol.md] |
| `bkColor` | string | required | Tail 8, BK_COLOR: backlight colour name, looked up in a colour table by Uniden's client [RH536 Form1.cs] [X36 p.5] [PLAN017 p.4]; always OFF on the SDS150, a vestige of the x36's coloured backlight [WEB radiocli oddities.md] |
| `bkDimmer` | string | required | Tail 9, BK_DIMMER: backlight dimmer, shown as text by Uniden's client [RH536 Form1.cs] [X36 p.5]; 3 with the light on and 0 with it off on the SDS150 [WEB radiocli protocol.md]; 3 in the V2.00 example [RC2 p.5] |

- The SDS specs print all nine tail fields as RSV [RC2 p.5]. The names here are the ones Uniden's RH-536HP client reads them by, in order: SQL, MUT, RSV, WAT, LED_1, LED_2, SIG_LVL, BK_COLOR, BK_DIMMER [RH536 Form1.cs].
- An argument is refused: GST and STS reject an argument outright on the SDS150 [WEB radiocli protocol.md].

## History

- **BCD396T 2004**: Up to 8 lines of 16 characters, DSP_FORM of 4-8 digits, and a four-field tail SQL, MUT, BAT, WAT [BCD396T p.12].
- **PLAN017 0.17**: The 2015 x36 plan prints the 20-line form with seven RSV fields then BK_COLOR and BK_DIMMER [PLAN017 p.4].
- **X36 1.05**: Command no. 5 of the BCDx36HP spec; same reply line as the plan (seven RSV, BK_COLOR, BK_DIMMER) with the note that STS is kept for old scanners, PSI is better, and non-ASCII codes are in the Font Data Specification [X36 pp.3-5].
- **RC001 0.01**: The SDS spec replaces the two named tail fields with RSV, giving nine RSV, and shades the reply line as changed; the compatibility note is kept [RC001 p.5].
- **RC200 1.02**: Unchanged from V0.01 [RC200 p.5].
- **RC2 2.00**: Drops the compatibility note and instead defines DSP_FORM, the line fields and the style characters, with a menu-screen example whose tail is 0,1,0,0,,,0,OFF,3 [RC2 pp.4-5].

## Timing

- Round trip: median 11.1 ms, max 62.8 ms
- 20 reads on SDS100 1.23.15: median 11.1 ms, max 62.8 ms [RESEARCH ../NEXT.md].
- Uniden's RH-536HP client polls STS, then VOL and SQL, from a 5 ms timer, so effectively back to back [RH536 Form1.cs] [RH536 Form1.Designer.cs].
- STS shows a key landing at once; GSI lags the screen by about 1.5 s after a hold or a setting change [RF sds100-behavior.md].

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `STS (31 reads in one session)` | `31 frames, frame_errors 0; the link healthy after every read` | Closes the theory that a glyph byte equal to CR or LF could split a frame. The frames carried 0xA8 0xA9 on line 1 and 0x8B 0x8C 0x8D on line 16 and none split a frame. (RESEARCH ../NEXT.md) |
| 2026-09-28 | SDS100 1.23.15 | `STS (display read behind Import layout from scanner)` | `17 text/style pairs; each DSP_FORM bit predicted its field width exactly: 24 characters for 1, 30 for 0` | Shape only; the lines carried the owner's list and channel names and are not reproduced. (RESEARCH ../NEXT.md) |
| 2026-09-29 | SDS100 1.23.15 | `STS (several screens)` | `Glyph bytes in the text: 14 15 narrow FM; A8-AF signal bars; 1A 1B and 1C 1D scan direction up and down; 02 03 the Func mark; D0-D8 the Func soft-key graphic; 01 and 18 19 the replay bar; 92 93 the Priority Channel glyph after the modulation while receiving; 94-97 AVOID` | 92 93 was first read locally as list arrows and corrected on 2026-10-02 from the SDS200 Font Data Specification after the owner saw a reverse-video P. Browsers decoding latin1 as windows-1252 mangle 0x80-0x9F. (RESEARCH sources/sds100-observed.json) |

## Reported

Seen by someone else on their hardware, or in notes this project does not treat as a source of truth; not repeated here yet.

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-10-02 | SDS100 1.23.15 | `STS in a menu` | `Title line styled with _ across it, the cursor row styled with * across it; large lines 24 characters, normal 30` | Menus are drawn as the spec's example says. Submenus and value lists look alike; a value list opens with the cursor on the current setting. Date is the commit date of RadioFreq's note; the observation was made on the owner's SDS100 (1.23.15) while building its demo radio. From RadioFreq's notes on the same radio; not a source of truth, so reported until repeated here. (RF docs/live/sds100-behavior.md) |
| 2026-10-03 | SDS100 1.23.15 | `STS after KEY,^,P` | `The bottom two rows replaced by a VOLUME LEVEL caption with the level and battery voltage, and a 15-cell bar of 0x01 (filled), 0x18 (empty) and 0x19 (the last empty cell); the soft-key style row blank` | After Func then knob push the same rows show SQUELCH LEVEL and the bar. Each knob turn moves the level by one, here and in the S0 row's VOL: field. Date is the commit date of RadioFreq's note; the observation was made on the owner's SDS100 (1.23.15) while building its demo radio. From RadioFreq's notes on the same radio; not a source of truth, so reported until repeated here. (RF docs/live/sds100-behavior.md) |

## Errata

- The SDS specs mark all nine tail fields reserved [RC2 p.5] [RC200 p.5] [RC001 p.5]. The x36 spec and the 2015 plan name the last two BK_COLOR and BK_DIMMER [X36 p.5] [PLAN017 p.4], and Uniden's RH-536HP client reads all nine as SQL, MUT, RSV, WAT, LED_1, LED_2, SIG_LVL, BK_COLOR, BK_DIMMER [RH536 Form1.cs]. The SDS150 values 0,1,0,0,,,0,OFF,3 fit those names [WEB radiocli protocol.md].
- Naming conflict on tail fields 3, 5 and 6: Uniden's client calls field 3 RSV (always 0) and fields 5-6 the Close Call and alert LEDs [RH536 Form1.cs]; radiocli, reading from the BCD396T's SQL/MUT/BAT/WAT tail, calls field 3 battery low and fields 5-6 genuinely empty [WEB radiocli protocol.md] [BCD396T p.12]. On the SDS150 and in the V2.00 example fields 5-6 are empty, so neither reading has been seen filled on an SDS radio.
- The nine-field decode was done on the SDS150, not yet on the SDS100 [WEB radiocli protocol.md]; the SDS100's undocumented PST ends in the same ...,OFF,3 pattern [RADIO 2026-09-29].
- V0.01 and V1.02 say STS is kept for old scanners and PSI is better [RC001 p.5] [RC200 p.5]; V2.00 drops the note and documents the fields instead [RC2 pp.4-5]. The Font Data Specification they point to is the SDS200's [FONT].

## Notes

- Parse by the form string: its length is the line count and each digit the line width; pad empty or short fields back to that width before indexing columns, because all-space fields arrive empty and a highlight bar can run past the trimmed text [RC2 p.11] [WEB radiocli protocol.md].
- Keep the reply as raw bytes and map bytes above 0x7F through the Font Data glyph table; they are icons, not text [RC001 p.5] [FONT] [RADIO 2026-09-29].
- GST returns the same screen plus LEDs and display mode in one round trip and is preferred where supported; STS is the fallback and the only screen read on the x36 line [WEB radiocli protocol.md] [X36 p.3].
- Other clients: Uniden's RH-536HP polls STS continuously, paints the lines, then reads the nine tail fields, using BK_COLOR for a colour swatch and BK_DIMMER as text [RH536 Form1.cs]; radiocli calls GST strictly better [WEB radiocli protocol.md].
- Still answers inside program mode on the SDS150 [WEB radiocli protocol.md]; PRG's screen there is ten large lines, form 1111111111 [WEB radiocli protocol.md].

## Sources

- RC2 p.4
- RC2 p.5
- RC2 p.11
- RC200 p.5
- RC001 p.5
- X36 p.3 (command list)
- X36 p.4
- X36 p.5
- PLAN017 p.4
- BCD396T p.12
- FONT p.2 (pp.2-6, glyph table)
- RADIO 2026-09-28 fw 1.23.15
- RADIO 2026-09-29 fw 1.23.15
- RESEARCH ../NEXT.md
- RESEARCH sources/sds100-observed.json
- RF docs/live/sds100-behavior.md
- RH536 Form1.cs
- RH536 Form1.Designer.cs
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB github/readmes/albeebe_radiocli_research_oddities.md
