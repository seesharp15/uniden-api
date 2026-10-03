# Command specification

Every serial command any source knows for the Uniden HomePatrol family, generated from the data package on 2026-10-03. 137 commands. Marks: ● measured on hardware, ◐ documented by Uniden, ◔ reported by a third party, ? inferred, ≠ sources conflict, × absent, · unknown.

## Remote command protocol, documented

| Command | Meaning | Effect | SDS100 | SDS150 | SDS200 | BCD436HP | BCD536HP | HP-1 | HP-2 | RC2 | RC200 | RC001 | X36 | PLAN017 | HP1 | BCD396T | Confidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [`APR`](./APR.md) | Toggle analysis pause/resume | reversible | ◐ | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | documented (seed) |
| [`AST`](./AST.md) | Start analysis | reversible | ● | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | documented (seed) |
| [`AVD`](./AVD.md) | Set avoid state | setting | ◐ | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | documented (seed) |
| [`DQK`](./DQK.md) | Read/write department quick keys | setting | ◐ | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | documented (seed) |
| [`DTM`](./DTM.md) | Read/write clock | setting | ● | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | documented (seed) |
| [`FQK`](./FQK.md) | Read/write favorites quick keys | setting | ● | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | conflicting (seed) |
| [`GCS`](./GCS.md) | Read charge status | read-only | ● | ◐ | ◐ | · | · | · | · | 2.00 |  |  |  |  |  |  | conflicting (seed) |
| [`GLT`](./GLT.md) | Enumerate scanner objects | read-only | ● | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | conflicting (seed) |
| [`GSI`](./GSI.md) | Read scanner information | read-only | ◐ | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | documented (seed) |
| [`GST`](./GST.md) | Read display and waterfall state | read-only | ◐ | ◐ | ◐ | · | · | · | · | 2.00 | 1.02 |  |  |  |  |  | conflicting (seed) |
| [`GW2`](./GW2.md) | Read binary FFT values | read-only | ◐ | ◐ | ◐ | · | · | · | · | 2.00 |  |  |  |  |  |  | conflicting (seed) |
| [`GWF`](./GWF.md) | Read FFT values | read-only | ◐ | ◐ | ◐ | · | · | · | · | 2.00 | 1.02 |  |  |  |  |  | documented (seed) |
| [`HLD`](./HLD.md) | Hold a selected object | reversible | ● | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | measured (seed) |
| [`JNT`](./JNT.md) | Jump to number tags | reversible | ◐ | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | documented (seed) |
| [`JPM`](./JPM.md) | Change scanner mode | reversible | ◐ | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | documented (seed) |
| [`KAL`](./KAL.md) | Send keepalive | reversible | ◐ | ◐ | ◐ | · | · | · | · | 2.00 |  |  |  |  |  |  | conflicting (seed) |
| [`KEY`](./KEY.md) | Press a front-panel key | reversible | ● | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  | 7.13 | documented (seed) |
| [`LCR`](./LCR.md) | Read/write location and range | setting | ◐ | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | documented (seed) |
| [`MDL`](./MDL.md) | Model identification | read-only | ◐ | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  | 7.13 | conflicting (seed) |
| [`MNU`](./MNU.md) | Open a menu | reversible | ● | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | measured (seed) |
| [`MSB`](./MSB.md) | Move back/exit menus | reversible | ● | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | documented (seed) |
| [`MSI`](./MSI.md) | Read current menu structure | read-only | ● | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | documented (seed) |
| [`MSV`](./MSV.md) | Set menu selection/input | setting | ◐ | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | documented (seed) |
| [`NXT`](./NXT.md) | Move forward from a target | reversible | ◐ | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | documented (seed) |
| [`POF`](./POF.md) | Power off | hazardous ⛔ | ◐ | ◐ | ◐ | · | · | · | · | 2.00 |  |  |  |  |  | 7.13 | conflicting (seed) |
| [`PRV`](./PRV.md) | Move backward from a target | reversible | ◐ | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | documented (seed) |
| [`PSI`](./PSI.md) | Stream scanner information | reversible | ◐ | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | documented (seed) |
| [`PWF`](./PWF.md) | Stream FFT values | reversible | ◐ | ◐ | ◐ | · | · | · | · | 2.00 | 1.02 |  |  |  |  |  | documented (seed) |
| [`QSH`](./QSH.md) | Tune and enter quick-search hold | reversible | ● | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  | 7.13 | conflicting (seed) |
| [`SQK`](./SQK.md) | Read/write system quick keys | setting | ● | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | conflicting (seed) |
| [`SQL`](./SQL.md) | Read/write squelch | setting | ◐ | ◐ | ◐ | · | · | · | · | 2.00 |  |  |  |  |  | 7.13 | conflicting (seed) |
| [`STS`](./STS.md) | Read display text and style | read-only | ● | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  | 7.13 | documented (seed) |
| [`SVC`](./SVC.md) | Read/write service filters | setting | ● | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | conflicting (seed) |
| [`URC`](./URC.md) | Read/write user recording state | setting | ◐ | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | documented (seed) |
| [`VER`](./VER.md) | Firmware identification | read-only | ● | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  | 7.13 | documented (seed) |
| [`VOL`](./VOL.md) | Read/write volume | setting | ● | ◐ | ◐ | · | · | · | · | 2.00 |  |  |  |  |  | 7.13 | conflicting (seed) |

## Remote command protocol, undocumented and preliminary

| Command | Meaning | Effect | SDS100 | SDS150 | SDS200 | BCD436HP | BCD536HP | HP-1 | HP-2 | RC2 | RC200 | RC001 | X36 | PLAN017 | HP1 | BCD396T | Confidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [`ALV`](./ALV.md) | Keepalive; returns OK to anything | read-only | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred (seed) |
| [`ATL`](./ATL.md) | purpose unknown (undocumented) | read-only | · | · | · | · | · | · | · |  |  |  |  |  |  |  | measured (seed) |
| [`BFH`](./BFH.md) | Band Scope Frequency Hold (x36) | read-only | · | · | · | ◐ | ◐ | · | · |  |  |  | 1.05 | 0.17 |  |  | documented (seed) |
| [`cdb`](./cdb.lc.md) | HomePatrol checksum check on/off | hazardous ⛔ | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | measured (seed) |
| [`cdc`](./cdc.lc.md) | audio codec status dump | read-only | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | measured (seed) |
| [`cds`](./cds.lc.md) | cds | read-only | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported (seed) |
| [`CFC`](./CFC.md) | purpose unknown (undocumented) | read-only | · | · | · | · | · | · | · |  |  |  |  |  |  |  | measured (seed) |
| [`cli`](./cli.lc.md) | cli | read-only | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported (seed) |
| [`crg`](./crg.lc.md) | crg | read-only | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported (seed) |
| [`DIR`](./DIR.md) | Directory listing of the SD card; refused | read-only | ● | · | · | · | · | · | · |  |  |  |  | 0.17 |  |  | inferred (seed) |
| [`DLC`](./DLC.md) | A counter or flag, possibly download progress | read-only | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred (seed) |
| [`EFM`](./EFM.md) | Enter firmware mode; HIGH RISK | hazardous ⛔ | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred (seed) |
| [`EPG`](./EPG.md) | Exit Program Mode (absent on the SDS) | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | measured (seed) |
| [`ESN`](./ESN.md) | Electronic serial number | read-only | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | measured (seed) |
| [`esn`](./esn.lc.md) | short serial number | read-only | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | measured (seed) |
| [`FPR`](./FPR.md) | File properties or prepare; refused | read-only | ● | · | · | · | · | · | · |  |  |  |  | 0.17 |  |  | inferred (seed) |
| [`FRX`](./FRX.md) | File receive, WRITES a file into the radio; refused | hazardous ⛔ | ● | · | · | · | · | · | · |  |  |  |  | 0.17 |  |  | conflicting (seed) |
| [`FTX`](./FTX.md) | File transmit, read a file out of the radio; refused | hazardous ⛔ | ● | · | · | · | · | · | · |  |  |  |  | 0.17 |  |  | conflicting (seed) |
| [`GFM`](./GFM.md) | Get firmware mode or version | read-only | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | conflicting (seed) |
| [`GGP`](./GGP.md) | purpose unknown (undocumented) | read-only | · | · | · | · | · | · | · |  |  |  |  |  |  |  | measured (seed) |
| [`GLG`](./GLG.md) | Get reception status | read-only | ● | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | conflicting (seed) |
| [`GRR`](./GRR.md) | purpose unknown (undocumented) | read-only | · | · | · | · | · | · | · |  |  |  |  |  |  |  | measured (seed) |
| [`GS2`](./GS2.md) | tagged screen read (undocumented) | read-only | · | · | · | · | · | · | · |  |  |  |  |  |  |  | measured (seed) |
| [`GSP`](./GSP.md) | purpose unknown (undocumented) | read-only | · | · | · | · | · | · | · |  |  |  |  |  |  |  | measured (seed) |
| [`MSM`](./MSM.md) | Mass storage mode: REBOOTS the radio | hazardous ⛔ | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred (seed) |
| [`MSN`](./MSN.md) | purpose unknown (undocumented) | read-only | · | · | · | · | · | · | · |  |  |  |  |  |  |  | measured (seed) |
| [`pas`](./pas.lc.md) | pas | read-only | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported (seed) |
| [`PRG`](./PRG.md) | Enter program mode | hazardous ⛔ | ● | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | measured (seed) |
| [`PST`](./PST.md) | Push status, the push-mode twin of STS | read-only | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | conflicting (seed) |
| [`PWR`](./PWR.md) | Signal power: RSSI and current frequency | read-only | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | measured (seed) |
| [`QKS`](./QKS.md) | Quick search, probably | read-only | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred (seed) |
| [`RBS`](./RBS.md) | Possibly reboot system; do not probe | destructive ⛔ | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred (seed) |
| [`rbt`](./rbt.lc.md) | rbt | hazardous ⛔ | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported (seed) |
| [`RBW`](./RBW.md) | unknown (undocumented, gone) | read-only | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | measured (seed) |
| [`RDB`](./RDB.md) | leave debug mode 2 (undocumented) | read-only | · | · | · | · | · | · | · |  |  |  |  |  |  |  | measured (seed) |
| [`rdc`](./rdc.lc.md) | receiver debug telemetry stream | hazardous ⛔ | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | measured (seed) |
| [`RGP`](./RGP.md) | purpose unknown (undocumented) | read-only | · | · | · | · | · | · | · |  |  |  |  |  |  |  | measured (seed) |
| [`sdc`](./sdc.lc.md) | silent; port may go deaf | hazardous ⛔ | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | measured (seed) |
| [`SDR`](./SDR.md) | SDR demo screen (undocumented, gone) | read-only | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | measured (seed) |
| [`SGP`](./SGP.md) | purpose unknown (undocumented) | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | measured (seed) |
| [`SLK`](./SLK.md) | Search or system lockout, probably | read-only | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred (seed) |
| [`SNF`](./SNF.md) | purpose unknown (undocumented) | read-only | · | · | · | · | · | · | · |  |  |  |  |  |  |  | measured (seed) |
| [`SQV`](./SQV.md) | Squelch value or voltage, probably | read-only | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred (seed) |
| [`SSC`](./SSC.md) | Scan control of some kind | read-only | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred (seed) |
| [`SUS`](./SUS.md) | Returns NOTHING; possibly suspend | destructive ⛔ | ● | · | · | · | · | · | · |  |  |  |  | 0.17 |  |  | conflicting (seed) |
| [`TST`](./TST.md) | Test mode: TST,X,UNIDEN_TEST_MODE | hazardous ⛔ | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred (seed) |
| [`UDP`](./UDP.md) | Returns NOTHING; networking | destructive ⛔ | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred (seed) |
| [`UHC`](./UHC.md) | Unknown | read-only | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred (seed) |
| [`WIN`](./WIN.md) | Window voltage: discriminator reading and frequency | read-only | ● | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | measured (seed) |

## HomePatrol tab-separated layer

| Command | Meaning | Effect | SDS100 | SDS150 | SDS200 | BCD436HP | BCD536HP | HP-1 | HP-2 | RC2 | RC200 | RC001 | X36 | PLAN017 | HP1 | BCD396T | Confidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [`AUF`](./AUF.md) | HomePatrol audio feed (tab-separated, checksummed) | read-only | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | conflicting (seed) |
| [`RMT`](./RMT.md) | HomePatrol remote/identity (tab-separated, checksummed) | read-only | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred (seed) |

## BCD396T legacy protocol (lineage only)

| Command | Meaning | Effect | SDS100 | SDS150 | SDS200 | BCD436HP | BCD536HP | HP-1 | HP-2 | RC2 | RC200 | RC001 | X36 | PLAN017 | HP1 | BCD396T | Confidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [`ACC`](./ACC.md) | Append Channel | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`ACT`](./ACT.md) | Append TGID | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`AGC`](./AGC.md) | Append Channel Group | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`AGT`](./AGT.md) | Append TGID Group | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`AGV`](./AGV.md) | Get/Set Auto Gain Control | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`AIR`](./AIR.md) | Get/Set On-Air Clone Settings | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`BAV`](./BAV.md) | Get Battery Voltage | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`BBS`](./BBS.md) | Get/Set Broadcast Screen Band Settings | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`BLT`](./BLT.md) | Get/Set Backlight | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`BSV`](./BSV.md) | Get/Set Battery Save | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`CIN`](./CIN.md) | Get/Set Channel Info | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`CLC`](./CLC.md) | Get/Set Close Call Settings | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`CLR`](./CLR.md) | Clear All Memory | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`CNT`](./CNT.md) | Get/Set LCD Contrast Settings | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`CPS`](./CPS.md) | Copy System | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`CSG`](./CSG.md) | Get/Set Custom Search Group | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`CSP`](./CSP.md) | Get/Set Custom Search Settings | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`CSY`](./CSY.md) | Create System | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`DCH`](./DCH.md) | Delete Channel | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`DGR`](./DGR.md) | Delete Group | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`DSY`](./DSY.md) | Delete System | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`FWD`](./FWD.md) | Get Fwd Index | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`GID`](./GID.md) | Get Current Talkgroup ID Status | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`GIN`](./GIN.md) | Get/Set Group Info | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`GLF`](./GLF.md) | Get Global Lockout Frequency | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`GLI`](./GLI.md) | Get Lockout TGID (for RVW L/O ID) | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`KBP`](./KBP.md) | Get/Set Key Beep | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`LOF`](./LOF.md) | Lockout Frequency | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`LOI`](./LOI.md) | Lockout ID (TGID) | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`MEM`](./MEM.md) | Get Memory Used | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`OMS`](./OMS.md) | Get/Set Opening Message | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`P25`](./P25.md) | Get/Set APCO Data Settings | reversible | · | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`PRI`](./PRI.md) | Get/Set Priority Mode | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`QGL`](./QGL.md) | Get/Set Group Quick Lockout | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`QSL`](./QSL.md) | Get/Set System Quick Lockout | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`REV`](./REV.md) | Get Rev Index | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`RMB`](./RMB.md) | Get Remains of Memory Block | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`SCO`](./SCO.md) | Get/Set Search/Close Call Settings | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`SCT`](./SCT.md) | Get System Count | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`SIH`](./SIH.md) | Get System Index Head | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`SIN`](./SIN.md) | Get/Set System Info | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`SIT`](./SIT.md) | Get System Index Tail | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`SSP`](./SSP.md) | Get/Set Service Search Settings | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`TFQ`](./TFQ.md) | Get/Set Trunk Frequency Info | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`TIN`](./TIN.md) | Get/Set TGID Info | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`TON`](./TON.md) | Get/Set Tone-Out Settings | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`TRN`](./TRN.md) | Get/Set Trunk Info | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`ULF`](./ULF.md) | Unlock Global L/O | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`ULI`](./ULI.md) | Unlock TGID (for RVW L/O ID) | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
| [`WXS`](./WXS.md) | Get/Set Weather Setting | reversible | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented (seed) |
