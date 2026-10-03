# Models

Uniden's HomePatrol family spans three protocols and two decades. The BCD396T's 2004 serial protocol set the reply classes and program mode [BCD396T p.7]. The HomePatrol-1, whose earliest listed firmware dates from 2010, introduced the database-driven design and a separate tab-separated protocol [HP1 p.5] [WEB uniden-info/HomePatrol_HomePatrolUpdates.html]. The BCD436HP and BCD536HP, with firmware listed from 2015, put that design into keypad radios with a comma-separated protocol [X36 p.3] [WEB uniden-info/BCD536HPFirmwareUpdate.html]. The SDS100 specification of 2018 was written from theirs, and the SDS200 and SDS150 followed [RC2 p.2] [RC2 p.1].

Each model page covers ports and USB identity, transports, firmware history, which commands exist and which arguments differ, value ranges, the menu tree, display geometry, known quirks, and what has been measured on hardware versus read from a document.

| Page | Model | Line |
|---|---|---|
| [SDS100](./sds100.md) | Handheld, the project's measured reference radio | SDS |
| [SDS150](./sds150.md) | Handheld, 2025, with GPS and Bluetooth LE | SDS |
| [SDS200](./sds200.md) | Mobile and base, with LAN | SDS |
| [BCD436HP](./bcd436hp.md) | Handheld | x36HP |
| [BCD536HP](./bcd536hp.md) | Mobile and base, with Wi-Fi | x36HP |
| [HomePatrol-1 and -2](./homepatrol.md) | Desktop touch-screen radios | HomePatrol |
| [BCD396T](./bcd396t.md) | The 2004 ancestor, for lineage only | BC/BCD |

## How claims are marked

Every claim carries a source tag in square brackets and one of these marks. Tables use the symbols; prose uses the words.

| Mark | Symbol | Meaning |
|---|---|---|
| measured | ● | Seen on the project's own SDS100, with the bytes and the date |
| documented | ◐ | A named Uniden document, or a published guide, says it |
| reported | ◔ | A third party saw it on their own hardware and said so |
| inferred | ? | A reasonable reading from names, reply shape or the family; untested |
| conflicting | ≠ | Sources disagree; each side is cited |
| absent | × | The radio refuses it, or a document says it does not exist |
| unknown | · | No source settles it |

### Source keys

| Key | Source |
|---|---|
| `RC2` | SDS Series Remote Command Specification V2.00 (2025), page |
| `RC200` | SDS100/SDS200 Remote Command Specification V1.02 (2023), page |
| `RC001` | SDS100 Remote Command Specification V0.01 (2018), page |
| `X36` | BCDx36HP Remote Command Specification V1.05, page |
| `PLAN017` | BCD436/536HP Remote Command Plan v0.17 (2015, preliminary), page |
| `MT107` | BCDx36HP Menu Tree Specification V1.07 (2017), page |
| `HP1` | HomePatrol-1 Remote Control Specification V2.05, page |
| `BCD396T` | BCD396T Operation Specification §7.13 (2003-2004), page |
| `VSN`, `RTSP`, `FONT` | SDS200 Virtual Serial on Network V1.00, RTSP, and Font Data V1.00 documents, page |
| `MAN` | SDS100 Owner's Manual (2024), page |
| `MARKS` | Mark's Scanners guides, page and section |
| `WEB` | A saved web source: Uniden's site, the RadioReference wiki and forums, project READMEs |
| `RADIO` | The project's SDS100, with date and firmware |
| `RF` | RadioFreq's notes and menu recording from the same SDS100; not a source of truth, so always cited as reported |
| `SDSCTL` | The sdsctl project's documentation, file path |
| `RH536` | Uniden's RH-536HP mkII remote-head client source, read for facts only, file name |
| `HPERC` | The HPe-rc HomePatrol-1 client, read for facts only |
| `RESEARCH` | The project's research notes, file name; not published |
| `data package` | A record in this repository's `src/data/`: file and record name |

## The family at a glance

| | SDS100 | SDS150 | SDS200 | BCD436HP | BCD536HP | HP-1 | HP-2 | BCD396T |
|---|---|---|---|---|---|---|---|---|
| Uniden part | UB383Z ◐ | UB391Z ◐ | UB384Z ◐ | UB376Z ◐ | UB375Z ◐ | · | · | · |
| `MDL` reply | `SDS100` ● | `SDS150GBT` ◔ | `SDS200` ◐ | `BCD436HP` ◐ | `BCD536HP` ◐ | none; tab form gives `HomePatrol-1` ◐ | · | `BCD396T` ◐ |
| Protocol | comma ●, tab layer ● | comma ◔, tab layer ◔ | comma ◔ | comma ◐ | comma ◐ | tab ◐ | · | BC/BCD comma ◐ |
| Ports | mini-USB ●, micro-USB ◐ | USB-C ◔ | mini-USB, micro-USB, USB-A, LAN, GPS ◔ | mini-USB, GPS plug ◐ | mini-USB, rear USB, DB-9 ◐ | mini-USB, GPS plug ◐ | mini-USB, GPS ◐ | · |
| USB IDs | `1965:001A` ●; sub-CPU `1965:0019` ? | · | · | · | · | · | · | · |
| Transports | USB serial ● | USB serial ◔; Bluetooth LE through Uniden's app ◐ | USB serial, UDP 50536, RTSP, FTP ◐ ◔ | USB serial ◐ | USB serial, Wi-Fi UDP 50536 ◐; RTSP ◔ | USB serial after the Extreme upgrade ◐ | USB audio and control ◐ | serial ◐ |
| Baud | 115200, a CDC formality ◔ | 115200 ? | 115200 ◔ | up to 115200 ◐ | up to 115200 ◐ | not stated ◐ | · | 9600-115200 ◐ |
| Screen read (`STS`) | 17 lines × 24/30 ● | 24/30 wide ? | 24/30 wide, up to 20 lines ◐ | widths not stated · | widths not stated · | no `STS` ◐ | · | 8 lines × 16 ◐ |
| Volume | 0-15 ◐ | 0-15 ◐ | 0-29 ◐ ◔ | no command ◐; client uses `VOL` ◔ | no command ◐; client uses `VOL` ◔ | 0-15 ◐ | · | 0-15 ◐ |
| Squelch | 0-15 ◐ | 0-15 ◐ | 0-19 ◐ ◔ | no command ◐ | no command ◐ | 0-15 ◐ | · | 0-15 ◐ |
| Sub-CPU | separate Sub firmware ◐; console on micro-USB ? | no Sub version listed ◐ | separate Sub firmware ◐ | one image ◐ | one image ◐ | · | · | · |
| Waterfall | paid key ◐ | included ◐ | paid key ◐ | × ◐; band scope ◐ | × ◐; band scope ◐ | band scope with Extreme ◐ | band scope with Extreme ◐ | · |
| GPS | external, on the USB ID pin ◔ | built in ◐ | external, RJ14 ◔ | external, 4-pin plug ◐ | external, DB-9 ◐ | external, 4-pin plug ◐ | external ◐ | · |
| Bluetooth | × ◐ | LE ◐ | · | · | · | · | · | · |
| LAN | × ◔ | × ◔ | yes ◐ | × ? | × ? | · | · | · |
| Wi-Fi | × ◔ | × ? | × ? | × ◐ | dongle ◐ | · | · | · |
| Specifications | RC001, RC200, RC2, MAN | RC2 | RC200, RC2, VSN, RTSP, FONT | X36, PLAN017 | X36, PLAN017, MT107 | HP1 | none | BCD396T |
| Menu tree file | yes ◔ | yes ◔ | none | none; use the BCD536HP's | yes ◐ | none | none | none |
| Hardware measured | the project's radio, 1.23.15 ● | radiocli, 1.00.37 ◔ | sdsctl, 1.26.01 ◔ | one 2018 forum report ◔ | none | none | none | none |
| Latest known firmware | 1.26.01 ◐ | 1.01.02 ◐ | 1.26.01 ◐ | 1.28.24 ◐ | 1.28.24 ◐ | 2.06(06) ◐ | · | · |

Sources, by row:

- **Part, `MDL`:** [RC2 pp.1, 4] [X36 p.4] [HP1 p.7] [BCD396T p.14] [RADIO 2026-10-01, fw 1.23.15] [WEB github/readmes/albeebe_radiocli_research_protocol.md] [data package models.json BCD436HP] [data package models.json BCD536HP].
- **Protocol:** [RC2 p.3] [X36 p.3] [HP1 p.5] [BCD396T p.7] [RADIO 2026-09-28, fw 1.23.15] [data package commands.json RMT].
- **Ports, USB IDs:** [RADIO 2026-09-28, fw 1.23.15] [MARKS SDS_100_200#usb cable] [RESEARCH hub/notes/subcpu-console.md] [WEB rr-wiki/SDS150.html] [WEB rr-wiki/SDS200.html] [MARKS 536_436_536#usb cable] [MARKS 536_436_536#using_gps] [MARKS HP_HP#power] [MARKS HP_HP#using gps].
- **Transports:** [VSN p.3] [RTSP p.1] [HP1 p.4] [MARKS HP_HP#update firmware] [WEB uniden-info/manuals/SDS150om.pdf p.46] [WEB radioreference-forums/sds200-ftp-setup-410963-p1.html] [WEB proscan/Using_MediaMTX_BCD536HP_SDS200_RTSP_Audio.pdf] [SDSCTL docs/transports.md].
- **Baud:** [BCD396T p.7] [HP1 p.4] [MARKS 536_436_536#setup gps] [WEB radioreference-forums/sds100-putty-385843-p1.html] [SDSCTL docs/transports.md].
- **Screen read:** [RESEARCH ../NEXT.md] [RC2 p.4] [X36 p.5] [HP1 pp.5-6] [BCD396T p.12].
- **Volume, squelch:** [RC2 pp.12-13] [X36 p.3] [RH536 Form1.cs] [HP1 pp.11-12] [BCD396T p.35] [SDSCTL docs/supported-models.md].
- **Sub-CPU:** [WEB uniden-info/SDS100FirmwareUpdate.html] [WEB uniden-info/SDS200FirmwareUpdate.html] [WEB uniden-info/SDS150FirmwareUpdate.html] [data package models.json BCD436HP] [RESEARCH hub/notes/subcpu-console.md].
- **Waterfall:** [WEB uniden-info/SDS100FirmwareUpdate.html] [WEB radioreference-forums/sds150-official-tech-495127-p1.html] [X36 pp.28-33] [MARKS HP_HP#extreme version].
- **GPS, Bluetooth, LAN, Wi-Fi:** [WEB rr-wiki/SDS100_GPS_receiver.html] [WEB uniden-info/manuals/SDS150om.pdf p.44] [MARKS SDS_100_200#setup gps] [MARKS 536_436_536#using_gps] [MARKS 536_436_536#WiFi_Setup] [MARKS HP_HP#using gps] [WEB radioreference-forums/sds100-putty-385843-p1.html] [SDSCTL docs/supported-models.md] [data package models.json SDS100].
- **Menu tree files:** [data package menus.json].
- **Hardware measured:** [RADIO 2026-10-01, fw 1.23.15] [WEB github/readmes/albeebe_radiocli_research_protocol.md] [SDSCTL docs/supported-models.md] [WEB radioreference-forums/sds100-protocol-docs-373083-p2.html].
- **Latest firmware:** [data package models.json SDS100] [data package models.json SDS150] [data package models.json SDS200] [data package models.json BCD436HP] [data package models.json BCD536HP] [data package models.json HP-1].

The SDS200's Bluetooth and the HomePatrols' network features are not stated in any source read, so those cells are unknown rather than absent.

## Command coverage by model

The data package records 225 command names: 85 in the comma protocol, 2 in the HomePatrol tab layer, 88 on the SDS100's sub-CPU console and 50 that exist only in the BCD396T document [data package commands.json]. This table counts how each is known per model. "No record" means no source says anything about the name on that model.

| Model | measured | documented | reported | inferred | conflicting | absent | unknown | no record |
|---|---|---|---|---|---|---|---|---|
| SDS100 | 52 | 10 | 24 | 72 | 2 | 52 | 13 | 0 |
| SDS150 | 0 | 9 | 64 | 0 | 0 | 0 | 0 | 152 |
| SDS200 | 0 | 20 | 18 | 0 | 0 | 1 | 1 | 185 |
| BCD436HP | 0 | 32 | 6 | 0 | 0 | 4 | 3 | 180 |
| BCD536HP | 0 | 33 | 5 | 0 | 0 | 4 | 3 | 180 |
| HP-1 | 0 | 3 | 0 | 0 | 0 | 0 | 2 | 220 |
| HP-2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 225 |

The BCD396T has no column in the data package; its document defines 63 commands, 50 of them legacy-only and 13 kept by the SDS line [data package commands.json]. The per-command availability is on each [command page](../commands/index.md).

For the 36 commands of the SDS specification V2.00 alone [data package commands.json]:

| Model | measured | documented only | reported | absent | unknown |
|---|---|---|---|---|---|
| SDS100 | 22 | 10 | 1 | 1 | 2 |
| SDS150 | 0 | 9 | 27 | 0 | 0 |
| SDS200 | 0 | 20 | 14 | 1 | 1 |
| BCD436HP | 0 | 26 | 3 | 4 | 3 |
| BCD536HP | 0 | 27 | 2 | 4 | 3 |

## The differences that matter to a client

- **Detect the model with `MDL` and never assume ranges.** Volume is 0-29 and squelch 0-19 on the SDS200, and 0-15 on the handhelds. *Documented* [RC2 pp.12-13]. Match the SDS150 by prefix, since it answers `SDS150GBT`. *Reported* [SDSCTL docs/supported-models.md].
- **Battery status differs.** `GCS` is refused by the SDS100 and answers on the SDS150. *Measured* [RADIO 2026-09-28, fw 1.23.15]; *reported* [WEB github/readmes/albeebe_radiocli_research_protocol.md].
- **Only the SDS200 and BCD536HP have a network.** Both use UDP port 50536 for the same commands. *Documented* [VSN p.3].
- **The x36 radios keep analysis modes the SDS dropped:** Band Scope, Raw Data Output and RF Power Plot. They have no waterfall and no `VOL` or `SQL` command. *Documented* [X36 pp.3, 28-33] [RC2 pp.32-33].
- **The HomePatrol tab layer survives in the SDS line.** The SDS100 and SDS150 still answer `RMT` and `AUF` with checksummed tab frames. *Measured* [RADIO 2026-09-28, fw 1.23.15]; *reported* [WEB github/readmes/albeebe_radiocli_research_protocol.md].
- **Program mode has no remote exit on the SDS100 or SDS150,** though the BCD396T and x36 had one. *Measured* [RADIO 2026-09-28, fw 1.23.15]; *reported* [WEB github/readmes/albeebe_radiocli_research_protocol.md]; *documented* [BCD396T p.15] [WEB uniden-info/BCD436HPFirmwareUpdate.html].
- **Everything not on the SDS100 is second-hand.** The SDS150 and SDS200 facts come from two third-party projects, and the x36 and HomePatrol facts almost entirely from documents [SDSCTL docs/supported-models.md] [WEB github/readmes/albeebe_radiocli_research_protocol.md].
