# Hidden and debug features

The SDS radios carry factory test modes, a debug log, unlisted commands, a P25 symbol stream and, on the SDS100, a second processor with its own console. This page says what is known of each and how risky it is. The documented protocol is on [Protocol](./protocol.md), the card files these features write are on [Files and the card](./files-and-card.md), and every command named here has a page under [Commands](./commands/index.md).

::: info How it is known
Each claim ends with a mark and its source. ● measured on the owner's radio (model, firmware, date) · ◐ documented by Uniden (document and page) · ◔ reported by a third party who tested it · ? inferred, untested · ≠ sources conflict (each side cited). The source keys are explained on [Sources](./sources.md).
:::

::: danger At your own risk
Nothing here is supported by Uniden. Some of it erases memory, drops the serial port or can only be left by removing power. Back up the card first.
:::

## Risk classes

| Risk | Meaning |
|---|---|
| safe to read | Prints information and changes nothing |
| changes state | Changes a setting, the receiver or the card; undone some other way |
| drops the port | The serial link goes away until the radio is power-cycled |
| power cycle to exit | Enters a mode whose only known exit is removing power |
| reboots | The radio restarts or changes USB identity |
| unknown | Accepted, but what it does is not established |

This library refuses the commands its data marks hazardous or silent unless the caller opts in. [data package commands.json]

## Power-on test modes

Holding keys while switching on reaches factory tests. The community list marks each one as working on the BCD436HP, BCD536HP, SDS100 and SDS200. Switching off ends them unless noted; on the SDS models To Scan ends the birdie search and the SAME test. Some lock the radio until power is removed, and the SDS100 may need several tries. ◔ [WEB rr-wiki/Uniden_Scanner_Test_Modes_for_the_HP_Series_scanners.html] None has been tried on the owner's radio. Keys are named as on the x36 line (SYST, DEPT, CHAN); on the SDS those are the three soft keys. ? inferred

| Keys held at power-on | Test | Risk |
|---|---|---|
| 1 + 0 + YES + ON | Initialize memory | changes state: erases user data |
| 0 + SYST + ON | Load test data; leave with Reset User Settings | changes state: replaces user data |
| 2 + 0 + ON | Birdie search in 5 kHz steps | changes state; To Scan exits on the SDS |
| 4 + SYST + ON | Search test in 5 kHz steps | power cycle to exit |
| 1 + SYST + ON | Close Call test | power cycle to exit |
| 7 + SYST + ON | Trunking test: Motorola, EDACS wide and narrow, LTR | power cycle to exit |
| 9 + SYST + ON | NOAA SAME test | changes state; To Scan exits on the SDS |
| 4 + CHAN + ON, 6 + SYST + ON | Tone-out standby | power cycle to exit |
| 3 + 0 + ON | Key touch and headphone test | power cycle to exit |
| 9 + CHAN + ON | Clock test | power cycle to exit |
| 1 + CHAN + ON, 3 + SYST + ON | Checkerboard screen | power cycle to exit |
| 2 + CHAN + ON, 3 + DEPT + ON | LCD contrast test | power cycle to exit |
| 3 + CHAN + ON | Boots with no screen | power cycle to exit |
| 1 + DEPT + ON | USB serial test | power cycle to exit |
| 3 + 9 + ON | Scan rate test | power cycle to exit |
| 5 + 9 + ON | Software version display | power cycle to exit |
| 2 + SYST + ON | Unnamed | unknown |
| AVOID + ON | Adds the debug log menu (next section) | changes state |

## The debug log

Uniden support collects debug logs this way: hold Avoid while switching on, choose Settings, Set Debug Log Mode, SD Card (File), scan for a minute or two, then set it Off. The files land in the card's `debug` folder. ◔ [WEB radioreference-forums/fw-1-04-01m-beta-373843-p1.html] [WEB rr-wiki/SDS100_and_SDS200_FAQ_Page.html]

- The menu entry stays until the next reboot, so its disappearance proves the radio restarted. ◔ [WEB radioreference-forums/debug-file-strange-issue-374761-p1.html]
- One user's log file reached about 220 MB within a few hours. Watch the card's free space. ◔ [WEB radioreference-forums/debug-file-strange-issue-374761-p1.html]
- The SDS100 menu tree recorded after a normal start has no such entry. ● [data package menus/SDS100-1.23.15.json]
- The log format is not published anywhere found. ? [RESEARCH hub/notes/web-serial-and-hidden.md]

Risk: changes state (writes the card until switched off).

## Undocumented commands on the main port

A walk of every three-letter upper-case name, AAA to ZZZ, on an SDS100 (firmware 1.23.15, 2026-09-28) found 26 names the specification omits. ● [RESEARCH undocumented-commands.md] It sent each name bare and with one empty field, so commands needing more fields were missed; 26 is a floor. ? [RESEARCH undocumented-commands.md] A 2018 sieve on firmware 1.03.01 found most of the same names. ◔ [WEB radioreference-forums/sds100-protocol-docs-373083-p1.html]

| Command | What it does | Risk | How known |
|---|---|---|---|
| [`PWR`](./commands/PWR.md) | Signal strength in dBm and the current frequency | safe to read | ● [RESEARCH undocumented-commands.md] |
| [`WIN`](./commands/WIN.md) | Discriminator window reading (0–255) and frequency | safe to read | ● [RESEARCH undocumented-commands.md] ◐ [BCD396T p.36] |
| [`GLG`](./commands/GLG.md) | One-line reception summary; every field empty when idle | safe to read | ● [RESEARCH undocumented-commands.md] |
| [`ESN`](./commands/ESN.md) | `ESN,<serial>,<suffix>,<flag>`; the serial number is personal data | safe to read | ● [RESEARCH undocumented-commands.md] |
| [`DLC`](./commands/DLC.md) | Answers `DLC,0`; purpose unknown | safe to read | ● [RESEARCH undocumented-commands.md] |
| [`PST`](./commands/PST.md) | A display dump shaped like `STS`; not seen to stream | safe to read | ● [RADIO 2026-09-29 fw 1.23.15] ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md] |
| [`GS2`](./commands/GS2.md) | The `GST` screen with a caller's tag echoed back | safe to read | ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md] |
| [`ALV`](./commands/ALV.md) | Keep-alive: `OK` to any argument; Uniden's own client sends it every 10 s | safe to read | ● [RESEARCH undocumented-commands.md] ◔ [RH536 RH-x36HP/Form2.cs] |
| [`QKS`](./commands/QKS.md), [`SQV`](./commands/SQV.md), [`SLK`](./commands/SLK.md), [`SSC`](./commands/SSC.md), [`UHC`](./commands/UHC.md) | Answer `CMD,ERR`: known names, arguments not found | unknown | ● [RESEARCH undocumented-commands.md] |
| [`RBS`](./commands/RBS.md) | Answers `RBS,ERR`; the name suggests a reboot | unknown | ? [RESEARCH undocumented-commands.md] |
| [`GFM`](./commands/GFM.md), [`EFM`](./commands/EFM.md) | With `UNIDEN`, enter and leave FTP mode on the SDS200 | changes state | ◔ [WEB radioreference-forums/sds200-ftp-setup-410963-p1.html] |
| [`DIR`](./commands/DIR.md), [`FPR`](./commands/FPR.md), [`FRX`](./commands/FRX.md), [`FTX`](./commands/FTX.md) | Card file commands; `NG` outside program mode | FTX changes state | ● [RESEARCH undocumented-commands.md] ◐ [PLAN017 pp.8–10] |
| [`PRG`](./commands/PRG.md) | Program mode: "Remote Mode", keypad locked; `EPG` does not exist | power cycle to exit | ● [RADIO 2026-09-28 fw 1.23.15] |
| [`MSM`](./commands/MSM.md) | Switches to USB mass storage | reboots | ● [RADIO 2026-09-28 fw 1.23.15] |
| [`SUS`](./commands/SUS.md) | Network discovery on the SDS200; silent over USB | unknown | ● [RESEARCH undocumented-commands.md] ◐ [PLAN017 pp.10–11] |
| [`UDP`](./commands/UDP.md) | Silent, with any argument | unknown | ● [RESEARCH undocumented-commands.md] |
| [`TST`](./commands/TST.md) | Factory test mode (below) | drops the port | ◔ [RESEARCH sources/owner-notes-2026-10-01.json] |
| [`RMT`](./commands/RMT.md), [`AUF`](./commands/AUF.md) | The HomePatrol tab-separated layer, with a byte-sum checksum | safe to read when bare | ● [RESEARCH undocumented-commands.md] ◐ [HP1 pp.4–5] |
| [`SDR`](./commands/SDR.md), [`RBW`](./commands/RBW.md) | Answered on 1.03.01; gone by 1.23.15. SDR showed a static demo picture | none now | ◔ [WEB radioreference-forums/sds100-protocol-docs-373083-p1.html] [WEB radioreference-forums/sds100-protocol-docs-373083-p2.html] ● [RESEARCH undocumented-commands.md] |

### Factory test mode over serial

`TST,<n>,UNIDEN_TEST_MODE` starts factory test `n`: 1 software versions, 2 Close Call, 4 NOAA SAME, 5 keys, alert LED and headphone, 7 tone-out; 3 and 6 are unknown. The serial port disconnects, and only switching off ends the test. ◔ [RESEARCH sources/owner-notes-2026-10-01.json] [WEB rr-wiki/Uniden_Scanner_Test_Modes_for_the_HP_Series_scanners.html] Test 1's screen shows the main and sub-CPU versions, two checksums and the serial number. ◔ [RESEARCH sources/owner-notes-2026-10-01.json] The bare and one-field forms answer `TST,ERR`, which is why the walk could not find the real form. ● [RESEARCH undocumented-commands.md]

## Lower-case commands

Case matters. Upper-case `CDB` and `CDC` answer bare `ERR`; the lower-case names are commands. ● [RESEARCH undocumented-commands.md] Lower case has not been walked systematically. ? [RESEARCH undocumented-commands.md]

| Command | What it does | Risk | How known |
|---|---|---|---|
| [`cdb`](./commands/cdb.lc.md)`,M,1` / `cdb,M,0` | Turns the checksum check for the tab-separated HomePatrol commands on or off | changes state | ◔ [WEB radioreference-forums/sds100-protocol-docs-373083-p2.html] [RESEARCH sources/owner-notes-2026-10-01.json] |
| `cdb,1` | Debug mode 1 | power cycle to exit | ◔ [RESEARCH sources/owner-notes-2026-10-01.json] |
| `cdb,2` | Debug mode 2; upper-case `RDB` leaves it | changes state | ● [RADIO 2026-10-01 fw 1.23.15] |
| [`cdc`](./commands/cdc.lc.md) | Eleven lines of audio codec state, with no prefix and no `OK` | safe to read | ● [RADIO 2026-10-01 fw 1.23.15] |
| [`esn`](./commands/esn.lc.md) | The serial number alone | safe to read | ● [RADIO 2026-10-01 fw 1.23.15] |
| [`rdc`](./commands/rdc.lc.md) | Starts a receiver telemetry stream; nothing tried stops it | power cycle to exit | ● [RADIO 2026-10-01 fw 1.23.15] |
| [`sdc`](./commands/sdc.lc.md) | No reply; on 1.03.01 the port then went deaf | drops the port | ◔ [WEB radioreference-forums/sds100-protocol-docs-373083-p1.html] |
| [`rbt`](./commands/rbt.lc.md) | Answered on 1.03.01; the name suggests reboot | unknown | ◔ [WEB radioreference-forums/sds100-protocol-docs-373083-p1.html] |
| [`cds`](./commands/cds.lc.md), [`cli`](./commands/cli.lc.md), [`crg`](./commands/crg.lc.md), [`pas`](./commands/pas.lc.md) | Answered on 1.03.01; nothing more known | unknown | ◔ [WEB radioreference-forums/sds100-protocol-docs-373083-p1.html] |

`RDB` answers bare `ERR` outside debug mode 2, so a command that exists only inside a mode looks like a non-command from outside. ● [RADIO 2026-10-01 fw 1.23.15]

After `rdc,OK`, each `rdc` line carries target and current frequency, filter output, noise, LNA, D/A, modulation, IF shift, a counter (`sq_wp`) that steps 1 to 5 after each retune, signal and squelch flags and a running count; other commands still answer between lines. ● [RADIO 2026-10-01 fw 1.23.15] [RESEARCH undocumented-commands.md] The field meanings are read from how the values move. ? inferred

## The P25 debug stream

In one debug mode the main port sends every received P25 symbol as a digit 0 to 3, mixed with text lines. ● [RADIO 2026-10-01 fw 1.23.15] [RESEARCH undocumented-commands.md] The text lines seen:

- `PLL,<8-digit frequency>` on every retune;
- tab-separated `SP` and `SC` events carrying `DA1` and `FIR2` values in hex;
- trunking events: ID decodes, channel-to-frequency lookups, and call lines naming the logical channel, group and source radio. ● [RESEARCH ../tools/console/p25decode.py]

What starts it is unsettled. ≠ The workshop's decoder sends `DBG,1` to start it [RESEARCH ../tools/console/p25decode.py]; the catalog records that the triggering send was not logged and was probably `cdb,1` or `cdb,2` [RESEARCH undocumented-commands.md]; and `DBG` is not among the names the upper-case walk found [RESEARCH undocumented-commands.md].

The workshop's decoder finds the P25 frame sync in the digit stream, allowing three symbol errors, and reads the NAC and frame type. It drops the status symbols, de-interleaves each 98-symbol block, runs a rate-1/2 trellis (Viterbi) decoder and checks the CRC of control-channel messages and data packets. Its settings are confirmed by CRCs passing on a capture from the radio. ● [RESEARCH ../tools/console/p25decode.py] The decoder is not in this library yet; the captures stay private because they hold real traffic.

Risk: as for the debug mode that produces it, power cycle to exit or `RDB`.

## The SDS100 sub-CPU console

The SDS100's micro-USB port is a serial console to the second processor, which digitizes and demodulates the IF. ◔ [WEB radioreference-forums/mystery-usb1-port-372168-p1.html] [WEB rr-wiki/SDS100.html] The facts below come from a static reading of Uniden's sub-CPU firmware images 1.03.06 and 1.03.15, which are plain ARM code; none has been tried on the owner's radio. ? [RESEARCH hub/notes/subcpu-console.md] The main-CPU image is encrypted, so the main port's command table cannot be read the same way. ? [RESEARCH firmware.md]

How the console behaves:

- It enumerates as a USB CDC serial port, product ID 0x0019 under Uniden's vendor ID 0x1965. ? [RESEARCH hub/notes/subcpu-console.md]
- Commands are single bytes. There is no Enter, prompt, echo or banner, and unknown bytes are dropped, so a bad key times out rather than answering `ERR`. ? [RESEARCH hub/notes/subcpu-console.md] ◔ [WEB radioreference-forums/mystery-usb1-port-372168-p1.html]
- It answers only after the host sets line coding, which terminal programs do on opening; the baud rate does not matter. Replies end in CR alone. ? [RESEARCH hub/notes/subcpu-console.md]
- The table has 74 entries in 1.03.06 and 77 in 1.03.15, and 13 more lower-case keys work on USB only. ? [RESEARCH hub/notes/subcpu-console.md]
- No key writes flash. A power cycle restores everything. ? [RESEARCH hub/notes/subcpu-console.md]

| Keys | What they do | Risk |
|---|---|---|
| [`V`](./commands/subcpu-56.md), [`M`](./commands/subcpu-4d.md), [`U`](./commands/subcpu-55.md) | Version, model (`SDS100-SUB`), a checksum of the flash | safe to read |
| [`.`](./commands/subcpu-2e.md), [`!`](./commands/subcpu-21.md), [`$`](./commands/subcpu-24.md), [`)`](./commands/subcpu-29.md), [`-`](./commands/subcpu-2d.md), [`?`](./commands/subcpu-3f.md) | DSP block statistics, tuner gains, signal level, tuner registers | safe to read |
| `o q w d r m z h l s v` (USB only) | Dump DSP buffers as decimal lines | safe to read |
| [`t`](./commands/subcpu-74.md), [`u`](./commands/subcpu-75.md) | Start a binary sample stream; press again to stop | changes state |
| [`(`](./commands/subcpu-28.md) | Prints an IF level but leaves two tuner bits changed | power cycle to exit |
| [`@`](./commands/subcpu-40.md), [`^`](./commands/subcpu-5e.md), [`*`](./commands/subcpu-2a.md), [`/`](./commands/subcpu-2f.md), [`#`](./commands/subcpu-23.md), [`+`](./commands/subcpu-2b.md) | Gain mode, LNA, mixer and VGA gains, low-pass filter; reception changes with nothing on the radio's screen | changes state |
| `0`–`9`, `a`, `b`, `e`–`l`, `x` | Retune the tuner to fixed presets, set the DSP oscillator | changes state |
| `N F A W B C` | Demodulation mode | changes state |
| `E G H I J K L T`, `S` | Enter a DSP test mode; `S` leaves it | changes state |
| [`D`](./commands/subcpu-44.md) | Takes the next four bytes as a number, even if they are keys | changes state |
| [`P`](./commands/subcpu-50.md), `p` | Drive a GPIO line of unknown purpose | unknown |
| bytes 0x80–0x90 | A gain ladder, apparently for machine use | changes state |

? [RESEARCH hub/notes/subcpu-console.md]; the gain and dump keys also ◔ [WEB radioreference-forums/mystery-usb1-port-372168-p1.html]

Two traps: the first press of a gain key jumps to manual gain 0, and the forum's `.MDL.` is three commands, the last of which (`D`) swallows the next four bytes. ? [RESEARCH hub/notes/subcpu-console.md] Whether the main CPU undoes console changes at the next retune is untested. ? [RESEARCH hub/notes/subcpu-console.md]

## Other models

The HomePatrol-1 and -2 hide P25 filter settings in Audio Options and reach a test menu with volume up and power held together. ◔ [WEB rr-wiki/Uniden_Scanner_Test_Modes_for_the_HP_Series_scanners.html]
