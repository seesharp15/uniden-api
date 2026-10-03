# HomePatrol-1 and HomePatrol-2

The HomePatrol-1 is the ancestor of the family's database-driven design: favorites lists, service types and scanning by location all start here, and the x36HP later moved them into keypad radios [MARKS HP_HP#overview] [MARKS 536_436_536#intro]. It is a desktop scanner with a 3.5-inch colour touch screen. *Documented* [MARKS HP_HP#overview]. The HomePatrol-2 is its successor, adding P25 Phase II. *Documented* [MARKS HP_HP#Main_Features].

Neither radio speaks the comma-separated protocol of the SDS and x36 lines. The HP-1 has its own tab-separated protocol with a checksum, and serial control exists only after a paid firmware upgrade called Extreme [HP1 pp.4-5] [MARKS HP_HP#update firmware]. No HomePatrol has been measured for this project. Marks and source keys are explained on the [model index](./index.md).

## Ports and USB identity

| Model | Port | Role | Mark | Source |
|---|---|---|---|---|
| HP-1 | mini-USB | Mass Storage for Sentinel, or Serial after the Extreme upgrade | documented | [MARKS HP_HP#update firmware] |
| HP-1 | GPS (4-pin mini plug) | External NMEA receiver over RS-232C | documented | [MARKS HP_HP#using gps] |
| HP-2 | mini-USB | Power, charging, Mass Storage, and USB audio and control; the USB prompt also offers DC Supply | documented | [MARKS HP_HP#power] [WEB rr-wiki/HomePatrol-2.html] |
| HP-2 | GPS | External NMEA receiver, not included | documented | [data package models.json HP-2] |

- **USB IDs are unknown for both models;** no source the hub holds gives them [data package models.json HP-1].
- **Serial drivers ship on the card,** in a USB Driver folder with separate Windows XP and Vista/7 driver files. The COM port number can change with the USB socket used. *Documented* [MARKS HP_HP#serial mode].
- **No `MDL` command.** The HP-1 names itself through `RMT MODEL`, which answers `HomePatrol-1`, and gives firmware, database and help-file versions through `RMT VERSION`. *Documented* [HP1 p.7].
- **What the HP-2 answers is not recorded.** No HP-2 remote-control document, capture or third-party note exists in the sources. *Unknown* [data package models.json HP-2].
- **The HP-2 ships with only a mini-USB cable** and runs and charges from USB. Below 500 mA it charges only while off. *Documented* [MARKS HP_HP#power].

## Transports

- **USB serial only,** and only after the Extreme upgrade. The specification says these remote controls are meant for the USB serial port. *Documented* [HP1 p.4] [MARKS HP_HP#update firmware].
- **Serial mode and Mass Storage are exclusive** choices at the USB prompt. Serial mode carries audio streaming, raw data output and serial control. *Documented* [MARKS HP_HP#update firmware] [MARKS HP_HP#serial mode].
- **Link settings:** 8-bit, no parity, ASCII, no flow control. No baud rate is given. Raw data output is the only binary stream. *Documented* [HP1 p.4].
- **The HP-2's USB audio and control** is listed as a feature; whether it needs a separate Extreme key is not recorded. *Unknown* [WEB rr-wiki/HomePatrol-2.html] [MARKS HP_HP#extreme version].

## The tab-separated protocol

The HomePatrol-1 Remote Control Specification V2.05 defines the frame, the checksum and two command families. *Documented* [HP1 pp.4-5].

- **Frame:** the command, a tab, the sub-command, a tab, any parameters each followed by a tab, the checksum, then CR [HP1 p.5].
- **Checksum:** the decimal sum of every byte before it, including the last tab [HP1 p.4]. The specification calls it two bytes; the SDS100 sends three or four decimal digits. *Conflicting* [HP1 p.4] [RADIO 2026-10-01, fw 1.23.15].
- **Errors:** `ERR` for a format, value or checksum error; `NG` when the command is invalid at the time. These are the same two classes as the BCD396T. *Documented* [HP1 p.4] [BCD396T p.7].
- **[`RMT`](../commands/RMT.md):** status, program mode in and out, model and version, system, department and channel holds and stepping, raw data output control, volume, squelch, global attenuation, mode jump, replay, record, mute and the three avoids [HP1 pp.5-15].
- **[`AUF`](../commands/AUF.md):** audio feeding. It hands the radio's replay recordings to the controller file by file in 4096-byte blocks, and deletes each file once sent. While it is on, replay and user recording are disabled [HP1 pp.16-17] [data package commands.json AUF].
- **Raw data output:** `RMT SFREQ` jumps to raw-data mode; `START` and `STOP` give no response. The output is 10-bit signed discriminator samples, two bytes each; the HPe-rc client reads it as 38,400 Hz 16-bit mono audio. *Documented* [HP1 p.19]; *reported* [HPERC hpe-rc.py].
- **`RMT STATUS`** returns, in one line, the frequency or TGID, modulation, attenuation, tone code, NAC, service type, the three names, squelch, mute, a 0-4 signal level, the list name, the unit ID name and the avoid flags [HP1 p.6]. It is close to the SDS line's undocumented `GLG`. *Inferred* [data package commands.json RMT].

### Spec history

| Version | Change | Source |
|---|---|---|
| 0.02 | Checksum method changed | [HP1 p.3] |
| 2.01 | Hold status reads; service type IDs; attenuation in `STATUS`; the full database is switched back on if every list is off on leaving program mode | [HP1 p.3] |
| 2.02 | `VOL`, `SQL`, `GATT`, `JPM`, `REC`, `MUTE` and the three avoids added | [HP1 p.3] |
| 2.03 | Avoid flags in `STATUS`; `REP` and `REP STATUS` added | [HP1 p.3] |
| 2.04 | Service type "other" | [HP1 p.3] |
| 2.05 | Filter status in `SFREQ` | [HP1 p.3] |

## Firmware history

| Model | Version | Date | Notable | Mark | Source |
|---|---|---|---|---|---|
| HP-1 | 1.02.00 | 2010-09-13 | LCD contrast range limited; more than 256 counties per state | documented | [WEB uniden-info/HomePatrol_HomePatrolUpdates.html] |
| HP-1 | 1.03.01 | 2011-05-12 | Faster power-on; hold fixes | documented | [WEB uniden-info/HomePatrol_HomePatrolUpdates.html] |
| HP-1 | 2.00 | not published | Extreme upgrade introduced | documented | [WEB uniden-info/HomePatrol_ExtremeUpdate.html] |
| HP-1 | 2.02 | 2012-01-07 | New remote commands: volume, squelch, attenuation, replay, record, mute, avoids | documented | [WEB uniden-info/HomePatrol_ExtremeUpdate.html] |
| HP-1 | 2.03.01 | not published | Low-pass filter switch for raw data output, with a remote command | documented | [WEB uniden-info/HomePatrol_ExtremeUpdate.html] |
| HP-1 | 2.05.03 | 2014-05-19 | Attenuator and GPS status indication; P25 fixes | documented | [WEB uniden-info/HomePatrol_HomePatrolUpdates.html] |
| HP-1 | 2.06(06) | not published | The current HP-1 firmware | documented | [WEB uniden-info/HomePatrol_HomePatrolUpdates.html] |
| HP-2 | none found | | No change log on Uniden's site; HomePatrol Sentinel 2.03.02 added HP-2 support | documented | [WEB uniden-info/HomePatrol_HomePatrolSentinel.html] [RESEARCH hub/notes/web-firmware-history.md] |

The Extreme key is 32 digits, tied to the radio's serial number, and needs firmware 2 or later. *Documented* [MARKS HP_HP#update firmware].

## Commands

Counts for the HP-1 [data package commands.json]. The HP-2 has no entry for any command.

| Status on HP-1 | Remote (comma) | HomePatrol tab | Sub-CPU console | BCD396T legacy | Total |
|---|---|---|---|---|---|
| documented | 1 | 2 | 0 | 0 | 3 |
| unknown | 2 | 0 | 0 | 0 | 2 |
| no record | 82 | 0 | 88 | 50 | 220 |
| **Total** | 85 | 2 | 88 | 50 | 225 |

- **Documented:** `RMT` and `AUF`, and `EPG`, which exists here as `RMT EPG` [HP1 pp.5-7, 16-17].
- **Unknown:** `MDL` and `VER`; the HP-1 answers their tab forms instead [HP1 p.7].
- **The SDS equivalents** of the holds, stepping, volume, squelch, mode jump and avoids are the comma commands `HLD`, `NXT`, `PRV`, `VOL`, `SQL`, `JPM` and `AVD`. *Inferred* [data package commands.json RMT].

**The SDS100 still answers this layer.** Bare `RMT` answers `RMT<TAB>ERR<TAB>494` and bare `AUF` answers `AUF<TAB>ERR<TAB>471`, each number being the checksum of the bytes before it. `RMT MODEL` returned `SDS100` with checksum 1018. *Measured* [RADIO 2026-09-28, fw 1.23.15] [RADIO 2026-10-01, fw 1.23.15]. `RMT VERSION` returned the model too, which disagrees with the HP-1 document. *Conflicting* [RADIO 2026-10-01, fw 1.23.15] [HP1 p.7]. A frame needs a correct checksum, or the debug command `cdb,M,0` to switch the check off. *Reported* [WEB radioreference-forums/sds100-protocol-docs-373083-p2.html]. Uniden's HomePatrol audio-feeding sample program connected to an SDS100 but received no files. *Reported* [data package commands.json AUF]. The SDS150 answers the same two errors. *Reported* [WEB github/readmes/albeebe_radiocli_research_protocol.md].

## Value ranges

| Quantity | Value | Mark | Source |
|---|---|---|---|
| Volume | 0-15, all modes | documented | [HP1 p.11] |
| Squelch | 0-15, all modes | documented | [HP1 p.12] |
| Signal level in `STATUS` | 0-4 | documented | [HP1 p.6] |
| Raw-data frequency | 1 Hz units | documented | [HP1 p.11] |
| Favorites lists | up to 256, plus the full database | documented | [MARKS HP_HP#version 2] |
| Name tags | up to 37 characters | documented | [MARKS HP_HP#Main_Features] |
| HP-2 volume and squelch | presumably the HP-1's; untested and undocumented | unknown | [data package models.json HP-2] |

## Menu tree

There is no HomePatrol menu tree in the data package, and the radios have no `MNU` or `MSI` commands; menus are reached only by touch [data package menus.json] [HP1 pp.5-15]. Mark's guide documents the menus, including the Advanced Menu where the Extreme key is entered [MARKS HP_HP#update firmware].

The HP-2 has a hidden P25 menu: in Audio Options, holding the blank lower-right area for about 2 s reveals P25 Filter A or B and P25 Mode, Auto or a level of 5-13; holding again adds P25 Logging to a debug folder. *Documented* [MARKS HP_HP#audio options].

## Display geometry

- **Colour touch screen,** 3.5 inches diagonal. *Documented* [MARKS HP_HP#overview].
- **The three centre rows** are System, Department and Channel; tapping a row holds that level. *Documented* [MARKS HP_HP#display].
- **No screen dump over serial.** The protocol has no `STS`; `RMT STATUS` returns named fields instead [HP1 pp.5-6].

## Known quirks

- **Audio feeding is destructive:** each replay recording is deleted once sent. *Documented* [data package commands.json AUF].
- **Plugging in a GPS resets the scan range to 0,** and Use or Ignore GPS cannot be changed without changing location or power-cycling. *Documented* [MARKS HP_HP#using gps].
- **The HP serial protocol was given privately** to third-party developers at launch, not published. *Documented* [MARKS HP_HP#serial mode].
- **Two Sentinels:** the HP-1 and HP-2 use HomePatrol Sentinel, separate from the BCDx36HP Sentinel of the later radios. *Documented* [WEB uniden-info/HomePatrol_HomePatrolSentinel.html].

## Measured on hardware vs read from a document

- **Measured on the owner's hardware:** no HomePatrol. Only the SDS100's answers to the tab layer, above.
- **Reported by others:** the HPe-rc client, which drives the HP-1 [HPERC hpe-rc.py]; the SDS150's tab-layer errors [WEB github/readmes/albeebe_radiocli_research_protocol.md].
- **Read from documents only:** the whole tab protocol, the value ranges, the firmware history and every HP-2 fact [HP1 pp.3-19] [MARKS HP_HP#update firmware] [WEB rr-wiki/HomePatrol-2.html].
