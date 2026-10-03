# BCD536HP

The BCD536HP (Uniden part UB375Z) is the mobile and base radio of the x36HP pair, with the [BCD436HP](./bcd436hp.md) as its handheld twin. The x36HP merged the HomePatrol-1's database-driven scanning into keypad radios, and the SDS line grew out of it: the first SDS100 specification was written from the BCDx36HP specification V1.05 [MARKS 536_436_536#intro] [RC2 p.2]. Of the pair, only the BCD536HP has Wi-Fi and a rear RS-232 port. *Documented* [MARKS 536_436_536#WiFi_Setup] [MARKS 536_436_536#using_gps].

No x36 radio has been measured for this project. The best evidence of how the radios behave is Uniden's own RH-536HP mkII remote-head client source, version 0.02.12, read for facts only [RH536 Form1.cs]. Marks and source keys are explained on the [model index](./index.md).

## Ports and USB identity

| Port | Role | Mark | Source |
|---|---|---|---|
| mini-USB (front, under E/yes) | Mass Storage or Serial Port, chosen at the USB prompt | documented | [MARKS 536_436_536#usb cable] |
| USB (rear) | Socket for the Wi-Fi dongle | documented | [MARKS 536_436_536#WiFi_Setup] |
| DB-9 RS-232 (rear, male) | GPS input, NMEA-0183 GGA and RMC at 4800 bps | documented | [MARKS 536_436_536#using_gps] |
| Wi-Fi dongle | Infrastructure or Access Point mode, up to 5 clients | documented | [WEB uniden-info/manuals/BCD436HPom.pdf p.41] |

- **`MDL` answers `BCD536HP`.** *Documented* [X36 p.4]. Not measured anywhere in the sources.
- **USB IDs are unknown.** The Windows serial driver is the one the SDS line uses. *Inferred* [WEB uniden-info/BCD536HP.html].
- **Set Serial Port covers both the front and rear ports,** with Off, 4800 (GPS default), 9600, 19200, 38400, 57600 and 115200 bps. *Documented* [MARKS 536_436_536#setup gps]. No source shows remote commands over the rear RS-232 port. *Inferred* from the shared setting [data package models.json BCD536HP].
- **Serial mode is chosen automatically** if USB is connected at boot and no key is pressed within 15 s, from firmware 1.10.02. *Documented* [WEB uniden-info/BCD536HPFirmwareUpdate.html].

## Transports

| Transport | What it is | Mark | Source |
|---|---|---|---|
| USB serial | The remote command protocol of the V1.05 specification | documented | [X36 p.3] |
| Wi-Fi, UDP 50536 | The same commands in datagrams; the SDS200's network spec reuses this port for BCD536HP compatibility | documented | [VSN p.3] [RH536 VirtualSerialClass.cs] |
| UDP discovery | Broadcast `SUS,UNIDEN,SCANNER` to port 50536 and wait 5 s for replies | documented | [PLAN017 pp.8-11] [RH536 SearchUnidenScanner.cs] |
| RTSP audio | Reported over Wi-Fi; not in the x36 specification | reported | [WEB proscan/Using_MediaMTX_BCD536HP_SDS200_RTSP_Audio.pdf] |

- **Remote control over Wi-Fi** arrived in firmware 1.05.01, together with updating the Wi-Fi unit through the scanner. *Documented* [WEB uniden-info/BCD536HPFirmwareUpdate.html].
- **Uniden's Siren app** is the companion app for the Wi-Fi dongle. *Documented* [MARKS 536_436_536#intro].
- **How Uniden's client talks:** it ends lines with CR, uses 1 MB buffers and 2 s timeouts, and reopens the port on errors. It sends `ALV` every 10 s and `PSI,150` every 5 s. *Documented* [RH536 VirtualSerialClass.cs] [RH536 Form2.cs].
- **Wi-Fi module updates:** Uniden's BC-WF1 updater kit holds an updater, a module image and an STM virtual COM port driver. It has been listed, not analysed [RESEARCH ../BRIEF.md].

## Firmware history

The BCD536HP and BCD436HP change logs match unless noted; the radios have one firmware image with no separate Sub version. *Documented* [WEB uniden-info/BCD536HPFirmwareUpdate.html] [data package models.json BCD436HP].

| Version | Date | Notable | Mark | Source |
|---|---|---|---|---|
| 1.05.01 | 2015-04-28 | Remote control over Wi-Fi; Wi-Fi unit updates through the scanner | documented | [WEB uniden-info/BCD536HPFirmwareUpdate.html] |
| 1.06.10 | 2015-04-10 | Analyze modes; a USB driver lock-up on some packet lengths fixed | documented | [WEB uniden-info/BCD536HPFirmwareUpdate.html] |
| 1.08.07 | 2015-09-03 | Menu navigation for the Siren protocol | documented | [WEB uniden-info/BCD536HPFirmwareUpdate.html] |
| 1.10.02 | 2015-12-04 | ProVoice; the remote `EPG` command fixed; serial mode auto-selected at boot | documented | [WEB uniden-info/BCD536HPFirmwareUpdate.html] |
| 1.11.15 | 2016-07-27 | DMR upgrade | documented | [WEB uniden-info/BCD536HPFirmwareUpdate.html] |
| 1.14.00 | 2018-03-26 | NXDN and IDAS upgrade | documented | [WEB uniden-info/BCD536HPFirmwareUpdate.html] |
| 1.15.00 | 2018-04-20 | `MSM,nnn`: Mass Storage for nnn seconds, then reboot to serial | documented | [WEB uniden-info/BCD536HPFirmwareUpdate.html] |
| 1.17 | 2018 | Wi-Fi noise fixed | documented | [WEB uniden-info/BCD536HPFirmwareUpdate.html] |
| 1.28.16 | 2022-07-13 | New hardware could not decode 171.2250-173.9875 MHz; fixed | documented | [WEB uniden-info/BCD536HPFirmwareUpdate.html] |
| 1.28.24 | 2025-03-24 | DMR Tier 3 multi-block grant; five new weather alert codes | documented | [WEB uniden-info/BCD536HPFirmwareUpdate.html] |

The log dates 1.06.10 before 1.05.01. The dates are as published. *Conflicting* [WEB uniden-info/BCD536HPFirmwareUpdate.html].

## Commands

Counts by protocol for the BCD536HP [data package commands.json].

| Status on BCD536HP | Remote (comma) | HomePatrol tab | Sub-CPU console | BCD396T legacy | Total |
|---|---|---|---|---|---|
| documented | 33 | 0 | 0 | 0 | 33 |
| reported | 5 | 0 | 0 | 0 | 5 |
| absent | 4 | 0 | 0 | 0 | 4 |
| unknown | 3 | 0 | 0 | 0 | 3 |
| no record | 40 | 2 | 88 | 50 | 180 |
| **Total** | 85 | 2 | 88 | 50 | 225 |

- **Documented:** the 27 commands of the BCDx36HP specification V1.05: `APR`, `AST`, `AVD`, `DQK`, `DTM`, `FQK`, `GLT`, `GSI`, `HLD`, `JNT`, `JPM`, `KEY`, `LCR`, `MDL`, `MNU`, `MSB`, `MSI`, `MSV`, `NXT`, `PRV`, `PSI`, `QSH`, `SQK`, `STS`, `SVC`, `URC` and `VER` [X36 p.3]. Also [`BFH`](../commands/BFH.md), band-scope frequency hold, which is in the V1.05 body but missing from its index [data package commands.json BFH]; and [`MSM`](../commands/MSM.md), added in 1.15.00 [WEB uniden-info/BCD536HPFirmwareUpdate.html].
- **Planned, then cut:** the 2015 Remote Command Plan defines the file commands [`FTX`](../commands/FTX.md) (write a file to the card), [`FPR`](../commands/FPR.md) and [`FRX`](../commands/FRX.md) (read one), [`DIR`](../commands/DIR.md) (list a folder), all in program mode only, and marks them, `SUS` and `BFH` for deletion. *Documented* [PLAN017 pp.3, 8-11].
- **Reported:** [`VOL`](../commands/VOL.md) and [`SQL`](../commands/SQL.md) are not in V1.05, yet Uniden's client sends them and reads the levels back. *Reported* [X36 p.3] [RH536 Form1.cs]. [`ALV`](../commands/ALV.md) is the client's 10-second keep-alive [RH536 Form2.cs]. `PRG` and `EPG` existed, since 1.10.02 fixed the remote `EPG` command [WEB uniden-info/BCD536HPFirmwareUpdate.html].
- **Absent:** [`GCS`](../commands/GCS.md), [`GST`](../commands/GST.md), [`KAL`](../commands/KAL.md) and [`POF`](../commands/POF.md) are not in V1.05; later firmware is untested. *Documented* [X36 p.3].
- **Unknown:** `PWF`, `GWF` and `GW2`; the x36 line has no waterfall [data package commands.json PWF].
- **No record:** the SDS line's undocumented commands, the lower-case debug set and the HomePatrol tab layer have not been tried on an x36 in any source [data package commands.json].

**Arguments that differ from the SDS line:**

- **`AST` keeps all eight modes,** including `BAND_SCOPE`, `RAW_DATA_OUTPUT` and `RF_POWER_PLOT`, which the SDS specs mark removed. *Documented* [X36 pp.28-33] [RC2 pp.32-33].
- **`JPM` has no `WF_MODE`.** Uniden's client sends `JPM,SCN_MODE,-1` after playback where SDS clients send the unsigned 4294967295. *Documented* [X36 pp.8-9] [RH536 Form_PlayingSubWindows.cs].
- **`KEY` sheet, BCD536HP column:** `F`, `>`, `<` and `^` are the rotary knob; `V` is the volume-knob push; `Q` is the squelch-knob push; `T` is the service key; `Z` and `R` are the ZIP and range keys. *Documented* [X36 p.36] [RC2 p.37]. The client presses with `P`, and uses `H` on mouse-down and `R` on mouse-up; no x36 or SDS document lists those modes. *Documented* [RH536 Form1.cs] [X36 p.25].
- **`STS` tail:** seven reserved fields, then `BK_COLOR` and `BK_DIMMER` [X36 p.5]. Uniden's client reads the nine as squelch, mute, reserved, weather, two LEDs, signal level, backlight colour and dimmer. *Documented* [RH536 Form1.cs].
- **`AVD`** is printed with no comma before the status field in every version; Uniden's client puts the comma in. *Conflicting* [X36 p.7] [RH536 RemoteCommand.cs].

## Value ranges

| Quantity | Value | Mark | Source |
|---|---|---|---|
| Volume, squelch | No command in V1.05; read from GSI and set with `KEY` or the knobs | documented | [X36 p.3] |
| Squelch display | `S=NN` shown for 3 s while the knob turns | documented | [MARKS 536_436_536#display] |
| Wi-Fi clients in AP mode | up to 5 | documented | [WEB uniden-info/manuals/BCD436HPom.pdf p.41] |
| Client timers | `ALV` every 10 s; `PSI,150` every 5 s; 2 s timeouts | documented | [RH536 Form2.cs] [RH536 VirtualSerialClass.cs] |
| Discovery wait | 5 s | documented | [RH536 SearchUnidenScanner.cs] |
| Key beep | Off, 1-15, Auto | documented | [MARKS 536_436_536#settings] |

## Menu tree

The data file is [`menus/BCD536HP-MT107.json`](https://github.com/seesharp15/uniden-api/blob/main/src/data/menus/BCD536HP-MT107.json). It is Uniden's BCD536HP Menu Tree Specification V1.07 as written; no radio was read. *Documented* [MT107 p.1] [data package menus/BCD536HP-MT107.json].

- **Size:** 495 nodes and 16 top-level entries, with defaults from the specification's initial-value sheets [MT107 pp.24-27].
- **Top level** has Wi-Fi Setup and no Waterfall. Analyze offers System Status, LCN Finder and RF Power Plot. Display Options includes Adjust Contrast and Set Upside-down [data package menus/BCD536HP-MT107.json].
- **Hidden from MSI:** 14 nodes, including Analyze, Auto Locate, Band Defaults, the weather scans, Program SAME and Review Recordings. The specification says these cannot be remote-controlled. *Documented* [MT107 p.4].
- **No `MNU` entry points** are recorded, because they belong to the remote command specification [data package menus/BCD536HP-MT107.json].
- **Menu navigation** over serial arrived in firmware 1.08.06 and 1.08.07. *Documented* [WEB uniden-info/BCD436HPFirmwareUpdate.html] [WEB uniden-info/BCD536HPFirmwareUpdate.html].

## Display geometry

| Item | Value | Mark | Source |
|---|---|---|---|
| Panel | Monochrome dot-matrix, 64 by 288 pixels, reversible for upside-down mounting | documented | [data package models.json BCD536HP] |
| 3-line display mode | Func + 9 while holding a channel | documented | [MARKS 536_436_536#display options] |
| `STS` line widths | not stated; Uniden's client caps a line's attribute string at 36 characters | inferred | [RH536 LcdClass.cs] |
| `STS` tail | 9 fields | documented | [X36 p.5] |
| Dimmer | Manual, or Auto following the vehicle's lights on the orange wire | documented | [MARKS 536_436_536#set_backlight] |

The specification calls `STS` a compatibility command and says `PSI` is the better read. *Documented* [X36 p.5].

## Known quirks

- **An AST analysis needs the site enabled for scanning.** *Documented* [MARKS 536_436_536#Using Analyze].
- **Clear All Scan Avoids** (Func + hold Avoid) exists on the BCD536HP only. *Documented* [MARKS 536_436_536#review_scan_avoids].
- **Recordings** cannot be downloaded with Sentinel; ProScan and ARC536 can. *Documented* [MARKS 536_436_536#replay_options].
- **Uniden calls the x36 protocol documents** unsupported and preliminary; the 2015 plan and the menu tree are marked internal. *Documented* [WEB uniden-info/BCD536HPFirmwareUpdate.html].

## Measured on hardware vs read from a document

- **Measured on the owner's hardware:** nothing. The project has no x36 radio.
- **Reported by others:** firmware behaviour from Uniden's change log, the Siren app and RTSP over Wi-Fi [WEB uniden-info/BCD536HPFirmwareUpdate.html] [WEB proscan/Using_MediaMTX_BCD536HP_SDS200_RTSP_Audio.pdf].
- **From Uniden's client source:** the keep-alive and push timers, key modes, `STS` tail names, `VOL` and `SQL` use, and the discovery broadcast. These are Uniden's facts about the protocol, not measurements [RH536 Form1.cs] [RH536 Form2.cs].
- **Read from documents only:** the command set, the analysis modes, the key sheet and the whole menu tree [X36 pp.3-36] [PLAN017 pp.3-12] [MT107 pp.1-27].
