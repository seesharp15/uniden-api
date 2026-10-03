# BCD436HP

The BCD436HP (Uniden part UB376Z) is the handheld of the x36HP pair, with the [BCD536HP](./bcd536hp.md) as its mobile twin. Both speak the protocol of the BCDx36HP Remote Command Specification V1.05, from which the first SDS100 specification was written [X36 p.3] [RC2 p.2]. The SDS100's front panel and menus are reported functionally identical to the BCD436HP's. *Reported* [WEB rr-wiki/SDS100.html].

No BCD436HP has been measured for this project, and the only hardware report is a 2018 forum post. The protocol facts below are shared with the BCD536HP page, which covers Uniden's remote-head client in more detail. Marks and source keys are explained on the [model index](./index.md).

## Ports and USB identity

| Port | Role | Mark | Source |
|---|---|---|---|
| mini-USB (lower jack under the right-side flap) | Mass Storage or Serial Port, chosen at the USB prompt | documented | [MARKS 536_436_536#usb cable] |
| GPS (4-pin mini plug under the flap) | NMEA-0183 v3.01, GGA and RMC sentences at 4800 bps | documented | [MARKS 536_436_536#using_gps] |

- **`MDL` answers `BCD436HP`.** *Documented* [X36 p.4]. Not measured anywhere in the sources.
- **USB IDs are unknown.** The Windows serial driver is the same one the SDS line uses. *Inferred* [WEB rr-wiki/SDS100_and_SDS200_FAQ_Page.html].
- **USB power runs the radio without batteries in Serial Port mode only:** plug in, hold Power, then choose Serial Port. *Documented* [MARKS 536_436_536#usb cable]. A headless, serial-controlled radio is therefore the expected way to run it on USB power. *Inferred* [RESEARCH hub/notes/marks-x36hp.md].
- **No Wi-Fi.** The dongle and the Siren app belong to the BCD536HP. *Documented* [MARKS 536_436_536#main features].

## Transports

- **USB serial only.** *Documented* [X36 p.3] [data package models.json BCD436HP].
- **Baud rate:** Set Serial Port offers Off, 4800 (GPS default), 9600, 19200, 38400, 57600 and 115200 bps; no rate has been measured on this model. *Documented* [MARKS 536_436_536#setup gps]; 115200 is *inferred* from the family [data package models.json BCD436HP].
- **Serial mode is chosen automatically** if USB is connected at boot and no key is pressed within 15 s, from firmware 1.10.02. *Documented* [WEB uniden-info/BCD436HPFirmwareUpdate.html].

## Firmware history

One firmware image, with no separate Sub version. *Documented* [data package models.json BCD436HP].

| Version | Date | Notable | Mark | Source |
|---|---|---|---|---|
| 1.05.01 | 2015-04-28 | Analyze implemented; conventional scan faster | documented | [WEB uniden-info/BCD436HPFirmwareUpdate.html] |
| 1.08.06 | 2015-09-03 | Menu navigation added to the serial protocol (`MNU`, `MSI`, `MSV`, `MSB`) | documented | [WEB uniden-info/BCD436HPFirmwareUpdate.html] |
| 1.09.02 | 2015-10-27 | Replay can be turned off | documented | [WEB uniden-info/BCD436HPFirmwareUpdate.html] |
| 1.10.02 | 2015-12-04 | ProVoice; the remote `EPG` command fixed; serial mode auto-selected at boot | documented | [WEB uniden-info/BCD436HPFirmwareUpdate.html] |
| 1.11.15 | 2016-07-27 | DMR upgrade | documented | [WEB uniden-info/BCD436HPFirmwareUpdate.html] |
| 1.14.00 | 2018-03-26 | NXDN and IDAS upgrade; ENC and NAC display | documented | [WEB uniden-info/BCD436HPFirmwareUpdate.html] |
| 1.15.00 | 2018-04-20 | `MSM,nnn`: Mass Storage for nnn seconds, then reboot to serial | documented | [WEB uniden-info/BCD436HPFirmwareUpdate.html] |
| 1.28.14 | 2021-06-25 | Housekeeping for revised hardware | documented | [WEB uniden-info/BCD436HPFirmwareUpdate.html] |
| 1.28.15 | 2024-06-12 | NXDN fixes, including after a Band Scope restart | documented | [WEB uniden-info/BCD436HPFirmwareUpdate.html] |
| 1.28.24 | 2025-03-24 | DMR Tier 3 multi-block grant; five new weather alert codes | documented | [WEB uniden-info/BCD436HPFirmwareUpdate.html] |

## Commands

Counts by protocol for the BCD436HP [data package commands.json].

| Status on BCD436HP | Remote (comma) | HomePatrol tab | Sub-CPU console | BCD396T legacy | Total |
|---|---|---|---|---|---|
| documented | 32 | 0 | 0 | 0 | 32 |
| reported | 6 | 0 | 0 | 0 | 6 |
| absent | 4 | 0 | 0 | 0 | 4 |
| unknown | 3 | 0 | 0 | 0 | 3 |
| no record | 40 | 2 | 88 | 50 | 180 |
| **Total** | 85 | 2 | 88 | 50 | 225 |

- **Documented:** 26 of the V1.05 specification's 27 commands, `MSM` from 1.15.00, `BFH` and the four planned file commands `FTX`, `FPR`, `FRX` and `DIR`, which the 2015 plan marks for deletion [X36 p.3] [PLAN017 pp.3, 8-11] [WEB uniden-info/BCD436HPFirmwareUpdate.html].
- **[`AST`](../commands/AST.md)** is the 27th: documented with eight modes, and in 2018 `AST,BAND_SCOPE` on a BCD436HP answered `AST,OK` but produced no output. *Reported* [X36 pp.28-33] [WEB radioreference-forums/sds100-protocol-docs-373083-p2.html].
- **Reported:** [`VOL`](../commands/VOL.md) and [`SQL`](../commands/SQL.md), which V1.05 lacks but Uniden's remote-head client sends; [`ALV`](../commands/ALV.md), the client's keep-alive; and `PRG` and [`EPG`](../commands/EPG.md), since 1.10.02 fixed the remote `EPG` command [RH536 Form1.cs] [RH536 Form2.cs] [WEB uniden-info/BCD436HPFirmwareUpdate.html].
- **Absent:** [`GCS`](../commands/GCS.md), [`GST`](../commands/GST.md), [`KAL`](../commands/KAL.md) and [`POF`](../commands/POF.md) are not in V1.05. *Documented* [X36 p.3].
- **Unknown:** `PWF`, `GWF` and `GW2`; the x36 line has no waterfall [data package commands.json PWF].
- **No record:** the SDS line's undocumented commands, the lower-case debug set and the HomePatrol tab layer [data package commands.json].

**Arguments that differ:**

- **`AST`** keeps `BAND_SCOPE`, `RAW_DATA_OUTPUT` and `RF_POWER_PLOT`, removed in the SDS100. *Documented* [X36 pp.28-33] [RC2 pp.32-33].
- **`JPM`** has no `WF_MODE`. *Documented* [X36 pp.8-9].
- **`KEY` sheet, BCD436HP column:** `F` is the Func key, `V` is Backlight, `Q` and `T` have no key, and `A`, `B` and `C` are System, Department and Channel. *Documented* [X36 p.36].
- **`STS` tail:** seven reserved fields, then `BK_COLOR` and `BK_DIMMER`. *Documented* [X36 p.5].

## Value ranges

| Quantity | Value | Mark | Source |
|---|---|---|---|
| Volume, squelch | No command in V1.05; read from GSI and set with `KEY` or the knob | documented | [X36 p.3] |
| Volume readout | Press the scroll control, turn within 10 s | documented | [MARKS 536_436_536#squelch] |
| Contrast | 1-15 | documented | [MARKS 536_436_536#display options] |
| Charge time | 1-14 h | documented | [MARKS 536_436_536#battery_option] |
| Low-battery voltage | 3100-3400 mV, default 3300 | documented | [MARKS 536_436_536#battery_option] |
| P25 decode threshold | 0-20, in P25 Adjustment Mode (Vol, Func, Vol) | documented | [MARKS 536_436_536#p25_adjust] |

## Menu tree

There is no BCD436HP data file. Uniden's Menu Tree Specification is written for the BCD536HP, and the BCD436HP shares its sheets except Wi-Fi Setup and the upside-down and dimmer-polarity entries. *Documented* [data package menus/BCD536HP-MT107.json]. Use [`menus/BCD536HP-MT107.json`](https://github.com/seesharp15/uniden-api/blob/main/src/data/menus/BCD536HP-MT107.json) with those removed. The handheld adds:

- **Keypad Lock** in Settings: Func + Power toggles it, and only Channel, Func, Power/Light and the volume knob work while locked. *Documented* [MARKS 536_436_536#keypad_lock].
- **Battery Options:** Battery Save, Set Charge Time and Set Battery Low. *Documented* [MARKS 536_436_536#battery_option].
- **Display Unit ID** toggles between the Unit ID and the channel's service type. *Documented* [MARKS 536_436_536#display options].

## Display geometry

| Item | Value | Mark | Source |
|---|---|---|---|
| Panel | Monochrome dot-matrix with a convex lens and one backlight colour; the data package records 192 by 160 pixels | documented | [data package models.json BCD436HP] [MARKS 536_436_536#intro] |
| `STS` line widths | not stated in V1.05 | unknown | [X36 p.5] |
| `STS` tail | 9 fields | documented | [X36 p.5] |
| Battery readout | volts in the upper right after pressing the scroll control | documented | [MARKS 536_436_536#display options] |

## Known quirks

- **Batteries must be installed** for replay and recording to work. *Documented* [MARKS 536_436_536#intro].
- **It cannot charge while on;** it charges from USB with the radio off. *Documented* [MARKS 536_436_536#recharging].
- **There is no battery-type switch,** so alkaline cells must never be charged. *Documented* [MARKS 536_436_536#recharging].
- **The clock battery** charges only while the radio is on, takes about 50 h to fill and lasts over a week. *Documented* [MARKS 536_436_536#squelch].
- **Uniden calls the x36 protocol documents unsupported and preliminary.** *Documented* [WEB uniden-info/BCD536HPFirmwareUpdate.html].

## Measured on hardware vs read from a document

- **Measured on the owner's hardware:** nothing. The project has no BCD436HP.
- **Reported by others:** one 2018 `AST,BAND_SCOPE` exchange [WEB radioreference-forums/sds100-protocol-docs-373083-p2.html]; firmware behaviour from Uniden's change log [WEB uniden-info/BCD436HPFirmwareUpdate.html].
- **From Uniden's client source:** `VOL`, `SQL` and `ALV` use. The client opens a serial port for the x36 family, so it applies to this model too. *Inferred* [RH536 Form1.cs] [RH536 Form2.cs] [data package models.json BCD436HP].
- **Read from documents only:** the command set, the key sheet, the menu tree and every value in the tables above [X36 pp.3-36] [MT107 pp.1-27] [MARKS 536_436_536#settings].
