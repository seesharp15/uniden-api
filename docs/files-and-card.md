# Files and the SD card

An SDS-series radio keeps what it knows about its user as text files on its microSD card. This page covers the card's layout, the file families and their record tags, the settings that exist only in files, and the ways to reach the card. The serial side is on [Protocol](./protocol.md), the risky commands named here are on [Hidden and debug](./hidden-and-debug.md), and file-spec mistakes are on [Errata](./errata.md).

::: info How it is known
Each claim ends with a mark and its source. ● measured on the owner's radio (model, firmware, date) · ◐ documented by Uniden (document and page) · ◔ reported by a third party who tested it · ? inferred, untested · ≠ sources conflict (each side cited). The source keys are explained on [Sources](./sources.md).
:::

Facts marked measured and cited to `hub/notes/filespec-v2.md` come from real files read in the research workshop: a copy of an SDS100 card written by firmware 1.10.00, the profile files of an SDS100 on 1.23.15, and loose favorites files. Their values are an owner's settings, not factory defaults.

## The card at a glance

The card holds the favorites lists, profiles and settings, discovery sessions, recordings and the RadioReference database. ◐ [MAN pp.13–14] ◔ [MARKS SDS_SDS_Sentinel#memory] Cards of 1 to 32 GB work. Format one only with the SD Card Formatter tool, then let Sentinel's Clear User Data rebuild the folders. ◐ [MAN pp.13–14] [MAN p.58]

Every file sits under one root folder, `BCDx36HP`, a name inherited from the BCD436HP and BCD536HP. ◐ [FS2 p.3] Real SDS100 and SDS200 cards use it. ● [RESEARCH hub/notes/filespec-v2.md] ◔ [SDSCTL docs/favorites-format-research.md]

| Path under `BCDx36HP/` | What it holds | How known |
|---|---|---|
| `scanner.inf` | Model, serial number and firmware versions. Treat it as personal data. | ◐ [FS2 p.18] |
| `profile.cfg` | The active profile's settings | ◐ [FS2 pp.19–28] |
| `discvery.cfg` (sic) | Discovery session definitions | ◐ [FS2 p.44] |
| `app_data.cfg` | Resume state read at power-on | ◐ [FS2 p.3] |
| `favorites_lists/f_list.cfg` | One line per favorites list | ◐ [FS2 p.29] |
| `favorites_lists/f_nnnnnn.hpd` | One file per favorites list | ◐ [FS2 p.3] |
| `HPDB/hpdb.cfg`, `HPDB/s_nnnnnn.hpd` | Database index and one channel file per state | ◐ [FS2 p.3] [FS2 pp.18–19] |
| `HPDB/s_nnnnnn.avd` | Permanent database avoids | ◐ [FS2 p.3] [FS2 p.45] |
| `audio/inner_rec/`, `audio/alert/` | Audio files; by their names, replay-buffer and alert recordings | ◐ [FS2 p.3] ? inferred from the names |
| `audio/user_rec/<8 hex digits>/` | One folder per user recording session | ◐ [FS2 pp.3, 5] |
| `discovery/Conventional/`, `discovery/Trunk/` | One folder per run: `summary.log`, `detail.log`, audio per channel | ◐ [FS2 pp.3–4] [FS2 pp.50–52] |
| `activity_log/` | Files named by time and system; no format given | ◐ [FS2 p.4] |
| `firmware/` | Update files; beta builds are copied here, then the radio is rebooted | ◐ [FS2 p.3] ◔ [WEB radioreference-forums/fw-1-04-01m-beta-373843-p1.html] |
| `debug/` | Debug logs, when that hidden mode is on | ◔ [WEB rr-wiki/SDS100_and_SDS200_FAQ_Page.html] |

Real cards differ from the drawing:

- Discovery run folders are named `<session>_RUN<nnnn>`, not `Session0001_Run0001`, and held only `summary.log`. ● [RESEARCH hub/notes/filespec-v2.md]
- The card copy had no `.avd` files, and no card copy has held an `app_data.cfg` or an activity log. ● [RESEARCH hub/notes/filespec-v2.md]
- Recordings are named year first (`YYYY-MM-DD_hh-mm-ss.wav`), discovery audio seconds first (`ss-mm-hh_DD-MM-YYYY.wav`). ◐ [FS2 pp.3–4]
- Session folder names are a 32-bit FAT date and time in hex. The spec's example has lost a digit and its sample decoder has two bugs. ◐ [FS2 p.5]

## File format basics

| Rule | Detail | How known |
|---|---|---|
| Lines | ASCII, one record per line; CRLF in files the radio wrote | ◐ [FS2 p.6] ◔ [SDSCTL docs/favorites-format-research.md] |
| Record | A tag, then TAB-separated fields; a field may join parts with `=`, `/` or `,` | ◐ [FS2 p.6] |
| Header | `TargetModel` and `FormatVersion` lines start every file | ◐ [FS2 p.10] |
| Header as written | SDS radios write `BCDx36HP` and `1.00` whatever the spec revision; read the model from `scanner.inf` | ● [RESEARCH hub/notes/filespec-v2.md] ◔ [SDSCTL docs/favorites-format-research.md] |
| IDs | `CountyId=5`, `TrunkId=12` and so on; favorites files leave them empty | ◐ [FS2 p.6] ◔ [SDSCTL docs/favorites-format-research.md] |
| Values | Names 0x20–0x7E, up to 64 characters; frequencies in integer hertz; positions in decimal degrees; times `MM/DD/YYYY hh:mm:ss`; switches `On` and `Off` | ◐ [FS2 pp.6–7] |
| Unset quick keys | Real files write `None`, not `Off` | ● [RESEARCH hub/notes/filespec-v2.md] |
| Talkgroup IDs | One string form per system type, with wildcards and an `i` prefix for individual calls | ◐ [FS2 pp.7–8] |

With the IDs empty, favorites files carry their hierarchy in record order: a system, its sites and their frequencies, then its departments and their channels. ◐ [FS2 pp.11–17] ◔ [SDSCTL docs/favorites-format-research.md]

Keep every field, empty ones included, and tolerate extra or missing trailing fields. An SDS100 on 1.26.01 wrote 118 fields per favorites-list line where the spec has 117, and site-frequency lines with eight or nine. ◔ [SDSCTL docs/favorites-format-research.md] A writer that keeps unknown fields verbatim restored that SDS100's card byte for byte after a reversible test. ◔ [SDSCTL docs/favorites-workspace-editor.md]

## File families and record tags

The specification defines 80 record tags, counting the two header tags. ◐ [FS2 pp.10–52]

| File | Record tags | How known |
|---|---|---|
| `*.hpd` | `Conventional`, `Trunk`, `AreaState`, `AreaCounty`, `FleetMap`, `UnitIds`, `AvoidTgids`, `DQKs_Status`, `Site`, `Rectangle`, `BandPlan_Mot`, `BandPlan_P25`, `C-Group`, `T-Group`, `C-Freq`, `TGID`, `T-Freq` | ◐ [FS2 pp.11–17] |
| `scanner.inf` | `Scanner` | ◐ [FS2 p.18] |
| `hpdb.cfg` | `DateModified`, `StateInfo`, `CountyInfo`, `LM`, `LM_Frequency` | ◐ [FS2 pp.18–19] |
| `profile.cfg` | `ProductName`, `GlobalSetting`, `SearchCommon`, `PresetBroadcastScreen`, `CustomBroadcastScreen`, `CurrentLocation`, `GpsOption`, `InterestingLocation`, `ServiceType`, `CustomServiceType`, `Weather`, `WxSameList`, `DisplayOption`, `Backlight`, `QuickKeys`, `Battery`, `OwnerInfo`, `ClockOption`, `RecordingOption`, `LimitSearch`, `CloseCall`, `ToneOut`, `Waterfall`, `CustomWfBand`, `WfColors`, `AvoidFreqs`, `IfxFreqs`, `BandDefault`, `DispOptItems`, `DispColors` | ◐ [FS2 pp.19–29] |
| `f_list.cfg` | `F-List` | ◐ [FS2 p.29] |
| `discvery.cfg` | `ConvDiscovery`, `TrunkDiscovery` | ◐ [FS2 p.44] |
| `s_nnnnnn.avd` | `Avoid` (system, site, department or channel) | ◐ [FS2 p.45] |
| `app_data.cfg` | `ModeInfo`, `ScanListType`, `ScanConvSystem`, `ScanTrunkSystem`, `ScanC-Group`, `ScanT-Group`, `ScanC-Freq`, `ScanTGID`, `ScanSite`, `ScanT-Freq`, `SearchWithScan`, `CustomSearch`, `QuickSearch`, `ToneOut`, `CloseCall` | ◐ [FS2 pp.46–49] |
| discovery logs | `RunInfo_C`, `RunInfo_T`, `Summary_C_Log`, `Summary_T_Log`, `Detail_C_Log`, `Detail_T_Log` | ◐ [FS2 pp.50–52] |

Before writing any of them:

- Database records always say avoid `Off`; database avoids live only in the `.avd` files. ◐ [FS2 pp.11–17]
- `app_data.cfg` names 24 modes and wraps the full record of the object being scanned. A program that writes the card must delete it. ◐ [FS2 p.3] [FS2 pp.46–49]
- `ToneOut` and `CloseCall` are settings in `profile.cfg` but a resume position in `app_data.cfg`. ◐ [FS2 p.26] [FS2 p.49]
- Fields 7 to 12 of `TrunkDiscovery` belong to the radio: write them back unchanged, and empty for a new session. ◐ [FS2 p.44]
- Service types are numbered 1–37 with gaps, custom types 208–217. ◐ [FS2 p.53] The serial [`SVC`](./commands/SVC.md) command's slots follow the same numbering. ◐ [RC2 p.7] [data package enums.json]
- Revisions add fields at the ends of records: Site NAC Operation (1.02), Filter (1.03–1.04), Audio Off Time (1.05), the waterfall records (1.07), the SDS150 fields (2.00). ◐ [FS2 p.2]

## Recordings

Uniden's recording format is a RIFF WAVE file whose `LIST`/`INFO` chunk names what was heard: system (`IART`), department (`IGNR`), channel (`INAM`), talkgroup or frequency (`ICMT`), product (`IPRD`), indices and service type (`IKEY`), close time (`ICRD`), unit ID (`ISRC`), tone or NAC (`ITCH`) and, from revision 3, the favorites list (`ISBJ`). The audio is 16-bit PCM, mono, 8 kHz. ◐ [WEB github/Bearcatter_bearcatter_docs/Wave_File_Format_and_Contents_r3.pdf pp.2–3] The document was written for the HomePatrol and has not been checked against an SDS recording. ? untested

## The 22 settings that exist only in files

Of the 196 settings in the file spec, 22 have no menu entry or key in the manual, Mark's Scanners' guides or the SDS100 menu tree recorded from the radio. ? [RESEARCH hub/notes/filespec-settings-map.md] That means no menu found, not proof that none exists.

The largest group is audio AGC and the digital decode threshold. The BCD536HP has them in its system, site, search, weather and tone-out menus. ◐ [MT107 pp.12, 18–19, 22, 24–25] The SDS100's matching menus on 1.23.15 do not. ◔ [RF apps/web/src/live/demo/recording.json] [data package menus/SDS100-1.23.15.json]

| # | Record: field | Values | How known |
|---|---|---|---|
| 1–4 | `SearchCommon`: analog AGC, digital AGC, threshold mode, threshold level | Off/On; Auto, Manual, Default; 5–13 | ◐ [FS2 pp.20–21] |
| 5 | `Weather`: analog AGC | Off/On | ◐ [FS2 p.23] |
| 6–9 | `LimitSearch`: the same four, per custom search | as above | ◐ [FS2 pp.25–26] |
| 10 | `ToneOut`: analog AGC, per channel | Off/On | ◐ [FS2 p.26] |
| 11 | `Conventional`, `Trunk`: analog and digital AGC | Off/On | ◐ [FS2 pp.11–12] |
| 12 | `Conventional`, `Trunk`, `Site`: threshold mode and level | as above | ◐ [FS2 pp.11–14] |
| 13 | `Trunk`: system NAC, in a field printed as reserved | `Srch`, 0–FFF | ◐ [FS2 pp.11–12] |
| 14 | `DisplayOption`: first reserved field | real files hold `8` | ● [RESEARCH hub/notes/filespec-v2.md] |
| 15 | `DisplayOption`: upside-down | Off/On; no effect on the SDS100 | ◐ [FS2 p.23] |
| 16 | `DisplayOption`: scan display mode | `Mode 1`, `Mode 2` | ◐ [FS2 p.23] |
| 17 | `Backlight`: five reserved fields | real files hold `Auto+`, `High`, `30` and others | ● [RESEARCH hub/notes/filespec-v2.md] |
| 18 | `OwnerInfo`: four message lines | up to 24 characters | ◐ [FS2 p.25] |
| 19 | `GpsOption`: Function (SDS150) | Off/On | ◐ [FS2 p.22] |
| 20 | `GlobalSetting`: Audio Off Time; a menu exists on the SDS200 only | 0 (never) to 30000 ms | ◐ [FS2 p.20] ◔ [MARKS SDS_100_200#audio off time] |
| 21 | `Site`: P25 control channel type (SDS150) | FDMA, TDMA | ◐ [FS2 pp.13–14] |
| 22 | `Waterfall`: first-message flag | Off/On | ◐ [FS2 p.27] |

Editing the card is the only known way to change these; whether the radio honours an edited value is untested. ? untested

## Ways to reach the card

| Path | Models | Read | Write | Serial link |
|---|---|---|---|---|
| USB mass storage | all | yes | yes | gone while mounted |
| FTP | SDS200 | yes | in FTP mode | stays up |
| Serial file commands | planned for the x36; refused on the SDS outside program mode | untested | untested | needs program mode, left only by a power cycle |

Each row is detailed, with its sources, in the sections below.

### USB mass storage

On connecting USB, the radio asks for Mass Storage (E) or Serial Port (the decimal key). ◔ [MARKS SDS_SDS_Sentinel#usb cable] Sentinel does all its work, including firmware and database updates, in mass storage. ◐ [MAN p.22] ◔ [MARKS SDS_SDS_Sentinel#checklist]

The undocumented [`MSM`](./commands/MSM.md) command does the same from the serial side: it answers `MSM,OK`, the serial port disappears and the card mounts. ● [RADIO 2026-09-28 fw 1.23.15] On the SDS150 that is one way until a power cycle. ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md] On the BCDx36HP, `MSM,<seconds>` mounts the card for that long, then reboots to serial. ◐ [WEB uniden-info/BCD536HPFirmwareUpdate.html] The timed form is untested on the SDS. ? untested

- Turn the radio off before unplugging, so it can write its own files. ◔ [MARKS SDS_SDS_Sentinel#usb cable]
- After writing program data, delete `app_data.cfg`. ◐ [FS2 p.3]
- Back up first and keep every field you do not understand, as sdsctl's writer does. ◔ [SDSCTL docs/favorites-workspace-editor.md]

### FTP on the SDS200

The SDS200's FTP server is set up under Settings, LAN Settings, Set FTP Server, with separate read-only and writable accounts. Reading needs nothing more. Writing needs FTP mode: send `GFM,UNIDEN` before and `EFM,UNIDEN` after. ◔ [WEB radioreference-forums/sds200-ftp-setup-410963-p1.html] (see [`GFM`](./commands/GFM.md), [`EFM`](./commands/EFM.md))

The FTP root is not the card root: favorites appear at `/favorites_lists`. A quick second login was refused while one was open. It is plain FTP, so keep it on a trusted network. ◔ [SDSCTL docs/favorites-ftp-research.md]

The SDS100 has no network; it answers `GFM,ERR` and `EFM,ERR` to the bare names. ● [RESEARCH undocumented-commands.md]

### Serial file commands behind program mode (untested)

Uniden's 2015 plan for the BCD436HP and BCD536HP defines four file commands, each valid only in program mode. ◐ [PLAN017 pp.8–10]

| Command | Plan's definition | How known |
|---|---|---|
| [`DIR`](./commands/DIR.md)`,<path>` | Lists a directory as an XML `DirInfo` document of `DIR` and `FILE` entries with name, date and size | ◐ [PLAN017 pp.9–10] |
| [`FPR`](./commands/FPR.md)`,<path>` | Opens a file for reading and returns its size | ◐ [PLAN017 p.9] |
| [`FRX`](./commands/FRX.md) | Sends that file as binary, then a text `SUM=` value | ◐ [PLAN017 p.9] |
| [`FTX`](./commands/FTX.md)`,<path>,<size>` | Writes a file: after `FTX,OK` the controller sends the bytes 100 ms later; the radio answers `SUM=`; errors 0001 (open) and 0002 (card full) | ◐ [PLAN017 pp.8–9] |

Paths start at `/BCDx36HP/` and run to 260 characters. ◐ [PLAN017 p.9] The plan's index marks all four for deletion, and no published specification has them. ◐ [PLAN017 p.3] [X36 p.3] The `DirInfo` dictionary is in the data package (`xml/DirInfo.json`).

The SDS100 still answers all four with `NG`, "not now", outside program mode, on 1.03.01 and 1.23.15. ● [RESEARCH undocumented-commands.md] ◔ [WEB radioreference-forums/sds100-protocol-docs-373083-p1.html] The SDS150 does the same. ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md]

Nobody has tried them inside program mode on an SDS. [`PRG`](./commands/PRG.md) enters it and locks the keypad, and the family's exit `EPG` answers bare `ERR`, so only a power cycle leaves. ● [RADIO 2026-09-28 fw 1.23.15] How `SUM=` is computed is not stated. ? untested The library refuses `FTX` unless the caller opts in, since a bad write can damage the card. [data package commands.json]

Note the direction: FTX writes to the radio; FPR then FRX read from it. ◐ [PLAN017 pp.8–9]

### The HomePatrol's audio feed

The HomePatrol-1's tab-separated `AUF` command set hands the radio's replay recordings to a controller one file at a time, deleting each after it is sent. ◐ [HP1 pp.16–17] The SDS100 answers a bare `AUF` with a checksummed `ERR`. ● [RESEARCH undocumented-commands.md] Uniden's audio-feeding sample program connected to it but received no files. ◔ [RESEARCH sources/owner-notes-2026-10-01.json] With the checksum field in place the SDS100 feeds them: `STS ON`, `INFO`, `INFO ACK`, `DATA` and `DATA ACK` until `EOT`, in 2048-byte blocks sent as hex. Each file is a WAV whose `LIST INFO` chunk names the system, department, channel, favorites list, time, NAC and unit ID. ● [RADIO 2026-10-05 fw 1.23.15] See [`AUF`](./commands/AUF.md).

## `.hpe` exchange files

Sentinel exports and imports single favorites lists as `.hpe` files. ◔ [MARKS SDS_SDS_Sentinel#export import list] A third-party tool reports the format as tab-delimited text, gzip-compressed, each byte XORed with 0x0C, ending in a signature line. ◔ [WEB github/readmes/swannman_sds100.README.md] It is a PC-side format; the card holds `.hpd` files. ? inferred from the card layout

## What no document covers

The file spec gives no format for the activity logs, and nothing on the SDS200's LAN settings, Auto Shutoff, Charge While On, the weather alert mode or the SAME alert history. ◐ [FS2 p.4] ? [RESEARCH hub/notes/filespec-settings-map.md]

## The card package

`packages/card` (`uniden-card`) reads and writes these files: favorites lists and database state files, the favorites index, the profile, the database index and avoids, discovery sessions and logs, the scanner information file and the resume file. Files round-trip byte for byte and unknown records survive. Every format decision cites a page of FS2 in the code; what the specification leaves open is marked `UNVERIFIED` and listed in the package README. Mass storage is the one access path written so far; the FTP and serial-file adapters are planned. See [the library pages](./library.md) and the package README on GitHub.
