# Protocol

How a program talks to an SDS100, SDS150, SDS200 or BCDx36HP over the remote-command link: settings, line format, reply classes, what the parser really checks, program mode, timing, and why one program must own the port. The commands are in the [command specification](./commands/index.md), the XML state documents on [State and display](./state-and-display.md), and mistakes in Uniden's documents on [Errata](./errata.md).

::: info How it is known
Each claim ends with a mark and its source. ● measured on the owner's radio (model, firmware, date) · ◐ documented by Uniden (document and page) · ◔ reported by a third party who tested it · ? inferred, untested · ≠ sources conflict (each side cited). The source keys are explained on [Sources](./sources.md).
:::

## Link settings

No SDS remote-command specification states a baud rate, parity, flow control or connection procedure; they define the grammar only. ◐ [RC001] [RC200] [RC2], absence checked in [RESEARCH hub/notes/rc-commands.md]. The settings below come from older Uniden documents and from people who connected.

| Setting | Value | How known |
|---|---|---|
| Physical link | USB CDC-ACM virtual serial port; the SDS100 enumerates as vendor 0x1965, product 0x001A | ● [RADIO 2026-09-28 fw 1.23.15] |
| USB mode | Choose Serial Port at the radio's USB prompt; Mass Storage turns the protocol off | ◔ [MARKS SDS_100_200#usb cable] [WEB radioreference-forums/sds100-putty-385843-p1.html] |
| Speed | 115200, as ProScan's author and HPe-rc use; set by the GPS menu's Set Serial Port item | ◔ [WEB radioreference-forums/sds100-putty-385843-p1.html] [HPERC hpe-rc.py] |
| Data format | 8 data bits, no parity, 1 stop bit, no flow control, ASCII, as stated for the BCD396T and HomePatrol-1 | ◐ [BCD396T p.7] [HP1 p.4] |
| Terminator | CR (0x0D) on every command and reply; the `GCS` reply alone is printed ending in LF | ◐ [RC2 pp.4, 12, 16] |

Whether the SDS100's USB port honours the speed at all is untested. ? inferred from the USB class

The SDS100's micro-USB port reaches the sub-CPU console, not this protocol; see [Hidden and debug](./hidden-and-debug.md). The SDS200 also speaks the protocol over the network, [below](#sds200-network-transport).

## Lines and fields

A command is one line of comma-separated fields ending in CR, and a reply repeats the command name as its first field. ◐ [RC2 pp.4–12] XML and binary replies are the exceptions, described below.

**Empty fields count.** `HLD,CFREQ,107` answered bare `ERR`, while `HLD,CFREQ,107,` was accepted and held the channel. ● [RADIO 2026-10-01 fw 1.23.15] Never trim trailing commas.

**A comma inside a value travels as a tab.** `MSV` input and `GST` display lines replace commas with TAB. ◐ [RC2 pp.10–11] On the SDS150 this held for any value in both directions. ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md] No quoting or escape grammar exists. ◐ [RESEARCH hub/notes/rc-commands.md]

**A display line of only spaces arrives as an empty field**, so pad it back before indexing by column. ◐ [RC2 p.11] ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md]

The family's older rules, from the BCD396T, are partly kept. ◐ [BCD396T pp.7–8]

| Family rule | On the SDS100 | How known |
|---|---|---|
| One command at a time, no transaction identifiers | Holds | ● [RADIO 2026-09-28 fw 1.23.15] |
| An empty field in a set means "leave unchanged" | Untested | ? |
| A set with a format error is aborted | Broken: a set with an unreadable value is applied | ● [RADIO 2026-09-29 fw 1.23.15] |

### Encoding

Database names are ASCII 0x20 to 0x7E, at most 64 characters, and XML replies declare UTF-8. ◐ [RC2 pp.16, 27] Display text from `STS`, `GST` and the undocumented `PST` also carries font glyph codes in 0x01–0x1F and 0x80–0xFF, such as 0xA8–0xAF for signal bars. ● [RADIO 2026-09-29 fw 1.23.15] Uniden's font document defines their shapes, and the data package maps them. ◐ [FONT pp.2-6] [data package glyphs.json]

Decode the link as Latin-1 (ISO 8859-1), one byte to one code point, then map display bytes through the glyph table on [State and display](./state-and-display.md). A browser asked for "latin1" decodes Windows-1252, which corrupts 0x80–0x9F. ● [RADIO 2026-09-29 fw 1.23.15] A UTF-8 decoder mangles the high bytes. ? inferred. Glyph bytes never break framing: 31 `STS` reads full of them had no framing error. ● [RADIO 2026-09-28 fw 1.23.15]

### Number formats

| Context | Format | How known |
|---|---|---|
| Frequency targets of `AVD`, `HLD`, `NXT`, `PRV` | Integer in 100 Hz units: 406 MHz is `4060000` | ◐ [RC2 p.14] |
| `QSH` frequency | The same: `QSH,1315500` tuned 131.55 MHz | ● [RADIO 2026-10-01 fw 1.23.15] |
| ScannerInfo `Freq` | `xxxx.xxxxMHz`, possibly with a leading space | ◐ [RC2 pp.17, 20] |
| Object `Index` | A RAM handle assigned when data loads, invalid once `DB_Counter` changes | ◐ [RC2 p.27] |
| `4294967295` | The Full Database, and any object the radio is not naming; it is -1 as an unsigned 32-bit number | ◐ [RC2 p.17] ● [RADIO 2026-09-28 fw 1.23.15] ? inferred |

## XML replies

`GLT`, `MSI`, `GSI`, `PSI`, `AST` and the undocumented `DIR` answer with a header line `CMD,<XML>,` followed by an XML document whose lines also end in CR. ◐ [RC2 pp.10, 16, 28] [PLAN017 p.10] The spec never prints the `GSI` header, but the SDS100 sends `GSI,<XML>,` like the rest. ● [RADIO 2026-09-28 fw 1.23.15] Finish a reply when the root element closes, not at the first CR. ? inferred from the framing

A long `GLT,FL` reply outran a reader that stopped early, and its tail was taken as the next command's reply. ● [RADIO 2026-10-01 fw 1.23.15] Real documents end with their closing root tag even where the printed examples do not. ◔ [WEB radioreference-forums/psi-clear-buffer-393843-p1.html]

Serial replies carry a `Footer` with `No` and `EOT`. On the SDS100, `EOT="0"` appears even on a complete one-frame reply, so over serial it does not mean more is coming. ● [RADIO 2026-09-28 fw 1.23.15] It looks like a leftover of the network framing. ? inferred from [VSN pp.3–4] Paging of long `GLT` replies is on [Lists and menus](./lists-and-menus.md).

## Binary replies

`GW2` waterfall data ◐ [RC2 pp.11–12], AST Raw Data Output samples ◐ [RC2 p.33], `FTX` and `FRX` file bodies ◐ [PLAN017 pp.9–10] and HomePatrol `AUF DATA` blocks ◐ [HP1 p.17] are binary. They may contain CR, LF and zero, so a line reader cannot decode them. ? inferred from the payload type

## Reply classes

| Reply | Meaning | Examples | How known |
|---|---|---|---|
| `CMD,<data>` | A data reply | `VOL,7`, `MDL,SDS100` | ● [RADIO 2026-09-28 fw 1.23.15] |
| `CMD,OK` | Parsed; not proof the value was understood or applied | `VOL,OK`, `MNU,OK` | ● [RADIO 2026-09-29 fw 1.23.15] |
| bare `CMD` | A set acknowledged with no fields, as printed for `VOL` and `SQL` and sent by the SDS150 | `VOL` | ◐ [RC2 pp.12–13] ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md] |
| bare `ERR` | Format or value error. On the SDS100 it answers both an unknown name and a known command with the wrong field count | `ZZZ`, `VOL,a,b` | ◐ [BCD396T p.7] ● [RADIO 2026-09-29 fw 1.23.15] |
| `CMD,ERR` | The name is known; the request was rejected | `PRG,ERR`, `URC,ERR,<code>` | ● [RADIO 2026-09-28 fw 1.23.15] ◐ [RC2 p.9] |
| `NG` or `CMD,NG` | Valid, but not now: the state or mode blocks it | `PRG,NG` in a menu; `NG` from `FQK` in a menu; `DIR,NG` outside program mode | ◐ [BCD396T p.7] ● [RADIO 2026-10-01 fw 1.23.15] [RADIO 2026-09-29 fw 1.23.15] |
| tab-separated | The HomePatrol layer, below | `AUF<TAB>ERR<TAB>471` | ● [RADIO 2026-09-28 fw 1.23.15] |
| nothing | By design for `KAL`; also the mark of some hazardous commands | `KAL` | ◐ [RC2 p.12] |

An empty line, a bare CR, also answers `ERR`. ◔ [WEB radioreference-forums/sds100-putty-385843-p1.html] The family also defines `FER` (framing) and `ORER` (overrun); neither appeared even when the buffer overflowed. ◐ [BCD396T p.7] ● [RADIO 2026-09-29 fw 1.23.15]

A bare `ERR` does not prove a command is absent. `RDB` answers it outside the debug mode it exits. ● [RADIO 2026-10-01 fw 1.23.15] The SDS100 walk of every three-letter name sent only zero- and one-field forms, so commands needing more fields were logged as absent. ● [RESEARCH undocumented-commands.md] An echoed name is the reliable sign a command exists. ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md]

### The HomePatrol tab layer

The SDS100 still answers `RMT` and `AUF` from the HomePatrol-1 protocol. Its frame is command, TAB, sub-command, TAB, arguments, TAB, checksum, CR. ◐ [HP1 p.5] The checksum is the decimal sum of every byte before it, tabs included, modulo 65536 (the spec's "2 byte"; long `AUF DATA` replies wrap ● [RADIO 2026-10-05 fw 1.23.15]); `ERR` covers format, value and checksum errors, and `NG` means invalid at the time. ◐ [HP1 p.4] [HPERC hpe-rc.py]

| Sent to the SDS100 | Reply | How known |
|---|---|---|
| `AUF` | `AUF<TAB>ERR<TAB>471` | ● [RADIO 2026-09-28 fw 1.23.15] |
| `RMT` | `RMT<TAB>ERR<TAB>494` | ● [RADIO 2026-09-28 fw 1.23.15] |
| `RMT` with `MODEL` | `RMT<TAB>MODEL<TAB>SDS100<TAB>1018` | ◔ [RESEARCH sources/owner-notes-2026-10-01.json] |

Each trailing number is exactly the byte sum of the text before it. ● [RESEARCH undocumented-commands.md] The comma forms `AUF,` and `RMT,` answer plain `ERR`. ● [RADIO 2026-09-28 fw 1.23.15] The lowercase `cdb,M,0` and `cdb,M,1` reportedly turn the checksum check off and on. ◔ [WEB radioreference-forums/sds100-protocol-docs-373083-p2.html] On the SDS100 the field after the last tab is always the checksum slot and must be present: `RMT<TAB>MODEL` answers `ERR`, while `RMT<TAB>MODEL<TAB>1` answers the model, and `AUF<TAB>STS<TAB>ON` is a read. Whether `cdb,M,0` was in effect during those tests is unknown. ● [RADIO 2026-10-05 fw 1.23.15] On the HomePatrol-1, feeding audio with `AUF` deletes each recording once sent. ◐ [HP1 p.17] See [`RMT`](./commands/RMT.md) and [`AUF`](./commands/AUF.md).

## What the parser really checks

The SDS100 checks the number of comma-separated fields and nothing about their content. ● [RADIO 2026-09-29 fw 1.23.15] [RADIO 2026-09-28 fw 1.23.15]

| Sent | Reply | Effect |
|---|---|---|
| `VOL,fdsjfkdls,fd` | `ERR` | Wrong field count; volume unchanged |
| `VOL,fdsjfkdlsfd` | `VOL,OK` | Unreadable value; volume set to 0 |
| `VOL,99` | `VOL,OK` | Out of range on a 0–15 radio, accepted |
| `MNU,NOPE` | `MNU,OK` | Unknown menu name accepted |
| `GLT,NOPE` | the full favorites-list document | Bad argument ignored |

So `OK` means the line parsed, any send with the right field count is a write, and the client must validate ranges and read the state back. ? inferred from the measurements. What the radio stores for a bad value varies: garbage became 0 in one session, and 99 read back as 7 in another. ● [RADIO 2026-09-29 fw 1.23.15] [RADIO 2026-09-28 fw 1.23.15] Whether other commands coerce the same way is untested.

### The 256-byte receive buffer

The command buffer holds 256 bytes including the CR, shown by three `VOL` sends that differed only in padding. ● [RADIO 2026-09-29 fw 1.23.15]

| Wire bytes, CR included | Result |
|---|---|
| 256 | Answered normally |
| 257 | No reply; the link wedged until reconnected |
| 258 | `ERR`; the link survived |

At 257 the CR has nowhere to go; at 258 an overflow check fires. ? inferred from the three results. Refuse frames over 256 bytes before sending, and do not re-test 257 casually.

## Program mode

The SDS specifications' "Program Mode Only" column is empty for every command in every version. ◐ [RC2 p.3] [RC200 p.3] [RC001 p.3] Program mode still exists: the undocumented `PRG` enters it, as on the BCD396T. ◐ [BCD396T pp.7–9]

| Fact | How known |
|---|---|
| `PRG` answers `PRG,OK` from scan mode and locks the keypad | ● [RADIO 2026-09-28 fw 1.23.15] |
| `PRG` inside a menu answers `PRG,NG`, the BCD396T rule | ● [RADIO 2026-10-01 fw 1.23.15] ◐ [BCD396T p.15] |
| The screen reads Remote Mode / Keypad Lock, and GSI reports Mode "Remote Mode", in no documented list | ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md] (SDS150 1.00.37) |
| `EPG`, the family's exit, answers bare `ERR` in and out of program mode | ● [RADIO 2026-09-28 fw 1.23.15] ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md] |
| Only a power cycle leaves; `JPM` is refused and key presses are discarded | ● [RADIO 2026-10-01 fw 1.23.15] ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md] |
| Inside it, `VOL`, `SQL`, `DTM`, `URC` and `GLT,FL` still answer; `SVC` and `LCR` answer `ERR`; `FQK` answers `NG` | ● [RADIO 2026-09-28 fw 1.23.15] |
| The file commands `FTX`, `FPR`, `FRX` and `DIR` were designed for program mode only | ◐ [PLAN017 pp.9–10] |

Treat [`PRG`](./commands/PRG.md) as hazardous: only someone at the power button can recover the radio. The file commands are on [Files and the card](./files-and-card.md).

## Timing

No Uniden document gives a timeout, busy code or retry rule. ◐ [RESEARCH hub/notes/rc-commands.md] Rows without a model are an SDS100 on 1.23.15.

| What | Time | How known |
|---|---|---|
| Round trip, documented read-only commands | median 4.5 ms over 300 sends | ● [RADIO 2026-09-28 fw 1.23.15] |
| `GSI` / `STS` / `GLT,FL` | median 22.8 / 11.1 / 11.3 ms; `STS` max 62.8 ms | ● [RADIO 2026-09-28 fw 1.23.15] [RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md] |
| Bare `ERR` | 1.0 ms | ● [RADIO 2026-09-28 fw 1.23.15] |
| Hold engages / system hold releases | 0.25 s / 2.06 s | ● [RADIO 2026-09-28 fw 1.23.15] |
| Leaving a menu with `MSB` | 0.22–0.26 s | ● [RADIO 2026-09-29 fw 1.23.15] |
| GSI catching up with the screen | about 1.5 s | ◔ [RF docs/live/sds100-behavior.md] |
| A favorites-list load | no answers at all for a minute or two (the owner's estimate) | ◔ [RF docs/live/sds100-behavior.md] |
| Uniden's own client | 2 s timeouts; reopens the port on errors | ◔ [RH536 VirtualSerialClass.cs] |

After a timeout the outcome is unknown: the command may have run, and its late reply would answer the next command. ? inferred from the framing and the late `GLT` tail above. Popup and Func timing are on [Operating the radio](./operating.md).

No document requires a keep-alive on serial. `KAL` has no reply and no stated interval ◐ [RC2 p.12], and it answered `ERR` on an SDS200E running 1.23.15. ◔ [WEB github/2E0LXY_SDS200.html] Uniden's own client sends the undocumented `ALV` every 10 s. ◔ [RH536 Form2.cs] The `PSI` push stopping after about three minutes is on [Analysis and streams](./analysis-and-streams.md).

## One owner per port

With no request identifiers, two programs on one port read each other's replies. ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md] On macOS a second process can open the same `/dev/cu.*` device without error and silently steal bytes; the first then times out while its connection looks healthy. ● [RADIO 2026-09-28 fw 1.23.15] The exclusive-open flag does not stop this; an advisory lock file does. ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md] Check what holds the device (`lsof`) before blaming a command.

Pushed `PSI`, `AST` and `PWF` documents share the line with replies, so route frames by command prefix. ? inferred

The front panel is a second owner. Quick-key toggles made on the radio are never reported; poll `FQK`, `SQK` and `DQK` to see them. ◔ [WEB radioreference-forums/sds100-protocol-docs-373083-p2.html] Some commands end the session outright: `MSM` reboots into mass storage ● [RADIO 2026-09-28 fw 1.23.15], and `TST` drops the port until power-down. ◔ [WEB rr-wiki/Uniden_Scanner_Test_Modes_for_the_HP_Series_scanners.html] See [Hidden and debug](./hidden-and-debug.md).

## SDS200 network transport

The SDS200 accepts the same commands over UDP port 50536, chosen for compatibility with the BCD536HP. One datagram carries one command and its reply, with no negotiation and no header. ◐ [VSN p.3] XML replies are split across datagrams, each ending in a footer whose `No` counts fragments and whose `EOT` marks the last; re-request when a number is missing. ◐ [VSN pp.3–4] There is no authentication or encryption, so keep it on a trusted network. ◔ [SDSCTL docs/transports.md] The SDS100 has no UDP control. ◔ [WEB radioreference-forums/sds100-putty-385843-p1.html]

| Service | Detail | How known |
|---|---|---|
| Discovery | Broadcast `SUS,UNIDEN,SCANNER` to port 50536; scanners answer with model, name, serial and address. Uniden's client waits 5 s | ◐ [PLAN017 p.11] ◔ [RH536 SearchUnidenScanner.cs] |
| Audio | RTSP on TCP port 554, G.711 µ-law, stream `scanner.au`; sdsctl decodes it as 8 kHz mono | ◐ [RTSP pp.1–2] ◔ [SDSCTL docs/audio.md] |
| Files | FTP, with writes bracketed by `GFM,UNIDEN` and `EFM,UNIDEN`; see [Files and the card](./files-and-card.md) | ◔ [WEB radioreference-forums/sds200-ftp-setup-410963-p1.html] |
