# Command specification

Every serial command any source knows for the Uniden HomePatrol family, generated from the data package on 2026-10-04. 225 commands. Marks: ● measured on hardware, ◐ documented by Uniden, ◔ reported by a third party, ? inferred, ≠ sources conflict, × absent, · unknown.

## Remote command protocol, documented

| Command | Meaning | Effect | SDS100 | SDS150 | SDS200 | BCD436HP | BCD536HP | HP-1 | HP-2 | RC2 | RC200 | RC001 | X36 | PLAN017 | HP1 | BCD396T | Confidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [`APR`](./APR.md) | Analyze pause/resume | reversible | ◐ | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | documented |
| [`AST`](./AST.md) | Analyze start | reversible | ● | ◐ | ◐ | ◔ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | measured |
| [`AVD`](./AVD.md) | Set avoid state | destructive | ◐ | ◔ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 | 0.17 |  |  | documented |
| [`DQK`](./DQK.md) | Department quick keys | setting | ● | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | measured |
| [`DTM`](./DTM.md) | Date and time | setting | ● | ◔ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | measured |
| [`FQK`](./FQK.md) | Favorites list quick keys | setting | ● | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | conflicting |
| [`GCS`](./GCS.md) | Read charge status | read-only | × | ◔ | · | × | × | · | · | 2.00 |  |  |  |  |  |  | conflicting |
| [`GLT`](./GLT.md) | Get list | read-only | ● | ◔ | ◔ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | measured |
| [`GSI`](./GSI.md) | Get scanner information | read-only | ● | ◔ | ◔ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | measured |
| [`GST`](./GST.md) | Read display and waterfall state | read-only | ◐ | ◔ | ◐ | × | × | · | · | 2.00 | 1.02 |  |  |  |  |  | conflicting |
| [`GW2`](./GW2.md) | Get waterfall FFT without separator | read-only | · | ◐ | × | · | · | · | · | 2.00 |  |  |  |  |  |  | conflicting |
| [`GWF`](./GWF.md) | Get waterfall FFT | read-only | ◐ | ◐ | ◔ | · | · | · | · | 2.00 | 1.02 |  |  |  |  |  | reported |
| [`HLD`](./HLD.md) | Hold a selected object | reversible | ● | ◔ | ◔ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 | 0.17 |  |  | measured |
| [`JNT`](./JNT.md) | Jump to number tags | reversible | ◐ | ◔ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 | 0.17 |  |  | documented |
| [`JPM`](./JPM.md) | Jump mode | reversible | ◐ | ◔ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | documented |
| [`KAL`](./KAL.md) | Send keepalive | read-only | · | ◔ | ◔ | × | × | · | · | 2.00 |  |  |  |  |  |  | conflicting |
| [`KEY`](./KEY.md) | Press a front-panel key | reversible | ● | ◔ | ◔ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 | 0.17 |  | 7.13 | conflicting |
| [`LCR`](./LCR.md) | Location and range | setting | ● | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | measured |
| [`MDL`](./MDL.md) | Model identification | read-only | ● | ◔ | ◔ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 | 0.17 |  | 7.13 | measured |
| [`MNU`](./MNU.md) | Open a menu | reversible | ● | ◔ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | measured |
| [`MSB`](./MSB.md) | Menu structure back | reversible | ● | ◔ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | measured |
| [`MSI`](./MSI.md) | Menu status info | read-only | ● | ◔ | ◔ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | measured |
| [`MSV`](./MSV.md) | Menu set value | setting | ● | ◔ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | measured |
| [`NXT`](./NXT.md) | Move forward from a target | reversible | ◐ | ◔ | ◔ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 | 0.17 |  |  | documented |
| [`POF`](./POF.md) | Power off | hazardous ⛔ | ◐ | ◔ | ◐ | × | × | · | · | 2.00 |  |  |  |  |  | 7.13 | conflicting |
| [`PRV`](./PRV.md) | Move backward from a target | reversible | ◐ | ◔ | ◔ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 | 0.17 |  |  | documented |
| [`PSI`](./PSI.md) | Push scanner information | reversible | ◔ | ◔ | ◔ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | reported |
| [`PWF`](./PWF.md) | Push waterfall FFT | reversible | ◐ | ◔ | ◔ | · | · | · | · | 2.00 | 1.02 |  |  |  |  |  | conflicting |
| [`QSH`](./QSH.md) | Tune and enter quick-search hold | reversible | ● | ◔ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 | 0.17 |  | 7.13 | measured |
| [`SQK`](./SQK.md) | System quick keys | setting | ● | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | conflicting |
| [`SQL`](./SQL.md) | Read/write squelch | setting | ● | ◔ | ◔ | ◔ | ◔ | · | · | 2.00 |  |  |  |  |  | 7.13 | conflicting |
| [`STS`](./STS.md) | Read display text and style | read-only | ● | ◔ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 | 0.17 |  | 7.13 | measured |
| [`SVC`](./SVC.md) | Service type settings | setting | ● | ◔ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | conflicting |
| [`URC`](./URC.md) | User record control | setting | ● | ◐ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 |  |  |  | measured |
| [`VER`](./VER.md) | Firmware identification | read-only | ● | ◔ | ◐ | ◐ | ◐ | · | · | 2.00 | 1.02 | 0.01 | 1.05 | 0.17 |  | 7.13 | measured |
| [`VOL`](./VOL.md) | Read/write volume | setting | ● | ◔ | ◔ | ◔ | ◔ | · | · | 2.00 |  |  |  |  |  | 7.13 | measured |

## Remote command protocol, undocumented and preliminary

| Command | Meaning | Effect | SDS100 | SDS150 | SDS200 | BCD436HP | BCD536HP | HP-1 | HP-2 | RC2 | RC200 | RC001 | X36 | PLAN017 | HP1 | BCD396T | Confidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [`ALV`](./ALV.md) | Keepalive | read-only | ● | ◔ | · | ◔ | ◔ | · | · |  |  |  |  |  |  |  | reported |
| [`ATL`](./ATL.md) | Purpose unknown (undocumented) | read-only | · | ◔ | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`BFH`](./BFH.md) | Band Scope Frequency Hold (x36) | reversible | · | · | · | ◐ | ◐ | · | · |  |  |  | 1.05 | 0.17 |  |  | documented |
| [`cdb`](./cdb.lc.md) | HomePatrol checksum switch and debug modes (lower case) | hazardous ⛔ | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | measured |
| [`cdc`](./cdc.lc.md) | Audio codec status dump (lower case) | read-only | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | measured |
| [`cds`](./cds.lc.md) | cds (lower case; purpose unknown) | read-only | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`CFC`](./CFC.md) | Purpose unknown (undocumented) | read-only | · | ◔ | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`cli`](./cli.lc.md) | cli (lower case; purpose unknown) | read-only | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`crg`](./crg.lc.md) | crg (lower case; purpose unknown) | read-only | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`DIR`](./DIR.md) | Directory listing of the SD card (refused outside program mode) | read-only | ● | ◔ | · | ◐ | ◐ | · | · |  |  |  |  | 0.17 |  |  | measured |
| [`DLC`](./DLC.md) | A counter or flag, possibly download progress | read-only | ● | ◔ | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`EFM`](./EFM.md) | End FTP mode (SDS200) | setting | ● | ◔ | ◔ | · | · | · | · |  |  |  |  |  |  |  | conflicting |
| [`EPG`](./EPG.md) | Exit program mode (absent on the SDS) | read-only | × | ◔ | · | ◔ | ◔ | ◐ | · |  |  |  |  |  |  | 7.13 | measured |
| [`ESN`](./ESN.md) | Electronic serial number | read-only | ● | ◔ | · | · | · | · | · |  |  |  |  |  |  |  | measured |
| [`esn`](./esn.lc.md) | Short serial number (lower case) | read-only | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | measured |
| [`FPR`](./FPR.md) | File prepare reception: open a card file and return its size | read-only | ● | ◔ | · | ◐ | ◐ | · | · |  |  |  |  | 0.17 |  |  | measured |
| [`FRX`](./FRX.md) | File receive: read a prepared file out of the radio | read-only | ● | ◔ | · | ◐ | ◐ | · | · |  |  |  |  | 0.17 |  |  | measured |
| [`FTX`](./FTX.md) | File transmit: write a file to the SD card | hazardous ⛔ | ● | ◔ | · | ◐ | ◐ | · | · |  |  |  |  | 0.17 |  |  | conflicting |
| [`GFM`](./GFM.md) | Enter FTP mode (SDS200) | setting | ● | ◔ | ◔ | · | · | · | · |  |  |  |  |  |  |  | conflicting |
| [`GGP`](./GGP.md) | Purpose unknown (undocumented) | read-only | · | ◔ | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`GLG`](./GLG.md) | Get reception status | read-only | ● | ◔ | · | · | · | · | · |  |  |  |  |  |  | 7.13 | conflicting |
| [`GRR`](./GRR.md) | Purpose unknown (undocumented) | read-only | · | ◔ | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`GS2`](./GS2.md) | Tagged screen read | read-only | · | ◔ | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`GSP`](./GSP.md) | Purpose unknown (undocumented) | read-only | · | ◔ | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`MSM`](./MSM.md) | Mass storage mode: reboots the radio | hazardous ⛔ | ● | ◔ | · | ◐ | ◐ | · | · |  |  |  |  |  |  |  | measured |
| [`MSN`](./MSN.md) | Silent; purpose unknown | read-only | · | ◔ | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`pas`](./pas.lc.md) | pas (lower case; purpose unknown) | read-only | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`PRG`](./PRG.md) | Enter program mode | hazardous ⛔ | ● | ◔ | · | ◔ | ◔ | · | · |  |  |  |  |  |  | 7.13 | measured |
| [`PST`](./PST.md) | Push status: an STS-shaped display dump | read-only | ● | ◔ | · | · | · | · | · |  |  |  |  |  |  |  | conflicting |
| [`PWR`](./PWR.md) | Signal power: RSSI and current frequency | read-only | ● | ◔ | ◔ | · | · | · | · |  |  |  |  |  |  |  | measured |
| [`QKS`](./QKS.md) | Quick search, probably | read-only | ● | ◔ | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`RBS`](./RBS.md) | Possibly reboot system; do not probe | read-only ⛔ | ● | ◔ | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`rbt`](./rbt.lc.md) | rbt (lower case): a status read, not a reboot | read-only | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | measured |
| [`RBW`](./RBW.md) | Unknown; gone by 1.23.15 | read-only | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`RDB`](./RDB.md) | Leave debug mode 2 | reversible | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | measured |
| [`rdc`](./rdc.lc.md) | Receiver debug telemetry stream (lower case) | hazardous ⛔ | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | measured |
| [`RGP`](./RGP.md) | Purpose unknown (undocumented) | read-only | · | ◔ | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`sdc`](./sdc.lc.md) | Silent; the port may go deaf (lower case) | hazardous ⛔ | ● | · | · | · | · | · | · |  |  |  |  |  |  |  | measured |
| [`SDR`](./SDR.md) | SDR demo screen (gone by 1.23.15) | reversible | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`SGP`](./SGP.md) | SAME group settings (family); refuses on the SDS | setting | × | ◔ | · | · | · | · | · |  |  |  |  |  |  | 7.13 | inferred |
| [`SLK`](./SLK.md) | Search or system lockout, probably | read-only | ● | ◔ | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`SNF`](./SNF.md) | Purpose unknown (undocumented) | read-only | · | ◔ | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`SQV`](./SQV.md) | Squelch value or voltage, probably | read-only | ● | ◔ | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`SSC`](./SSC.md) | Scan control of some kind | read-only | ● | ◔ | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`SUS`](./SUS.md) | Search Uniden Scanner: network discovery | read-only ⛔ | ● | ◔ | ◔ | · | · | · | · |  |  |  |  | 0.17 |  |  | reported |
| [`TST`](./TST.md) | Factory test mode | hazardous ⛔ | ● | ◔ | · | · | · | · | · |  |  |  |  |  |  |  | measured |
| [`UDP`](./UDP.md) | Silent; purpose unknown | read-only ⛔ | ● | ◔ | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`UHC`](./UHC.md) | Unknown | read-only | ● | ◔ | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`WIN`](./WIN.md) | Window voltage: discriminator reading and frequency | read-only | ● | ◔ | · | · | · | · | · |  |  |  |  |  |  | 7.13 | measured |

## HomePatrol tab-separated layer

| Command | Meaning | Effect | SDS100 | SDS150 | SDS200 | BCD436HP | BCD536HP | HP-1 | HP-2 | RC2 | RC200 | RC001 | X36 | PLAN017 | HP1 | BCD396T | Confidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [`AUF`](./AUF.md) | HomePatrol audio feed (tab-separated, checksummed) | destructive | ≠ | ◔ | · | · | · | ◐ | · |  |  |  |  |  | 2.05 |  | documented |
| [`RMT`](./RMT.md) | HomePatrol remote command family (tab-separated, checksummed) | setting | ≠ | ◔ | · | · | · | ◐ | · |  |  |  |  |  | 2.05 |  | documented |

## SDS100 sub-CPU console

| Command | Meaning | Effect | SDS100 | SDS150 | SDS200 | BCD436HP | BCD536HP | HP-1 | HP-2 | RC2 | RC200 | RC001 | X36 | PLAN017 | HP1 | BCD396T | Confidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [`!`](./subcpu-21.md) | Sub-CPU: tuner gain readback | read-only | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`#`](./subcpu-23.md) | Sub-CPU: cycle VGA mode | setting | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`$`](./subcpu-24.md) | Sub-CPU: signal level and gains | read-only | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`(`](./subcpu-28.md) | Sub-CPU: IF RSSI (changes two tuner bits) | hazardous ⛔ | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`)`](./subcpu-29.md) | Sub-CPU: RSSI in dBm | read-only | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`*`](./subcpu-2a.md) | Sub-CPU: cycle LNA gain 2 | setting | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`+`](./subcpu-2b.md) | Sub-CPU: cycle low-pass filter | setting | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`-`](./subcpu-2d.md) | Sub-CPU: R840 register dump | read-only | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`.`](./subcpu-2e.md) | Sub-CPU: DSP block dump | read-only | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`/`](./subcpu-2f.md) | Sub-CPU: cycle mixer gain | setting | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`0`](./subcpu-30.md) | Sub-CPU: tuner preset 0 (268550) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`1`](./subcpu-31.md) | Sub-CPU: tuner preset 1 (267550) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`2`](./subcpu-32.md) | Sub-CPU: tuner preset 2 (265550) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`3`](./subcpu-33.md) | Sub-CPU: tuner preset 3 (380750) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`4`](./subcpu-34.md) | Sub-CPU: tuner preset 4 (386750) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`5`](./subcpu-35.md) | Sub-CPU: tuner preset 5 (385750) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`6`](./subcpu-36.md) | Sub-CPU: tuner preset 6 (384750) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`7`](./subcpu-37.md) | Sub-CPU: tuner preset 7 (376750) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`8`](./subcpu-38.md) | Sub-CPU: tuner preset 8 (375750) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`9`](./subcpu-39.md) | Sub-CPU: tuner preset 9 (374750) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`?`](./subcpu-3f.md) | Sub-CPU: console gain counters | read-only | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`@`](./subcpu-40.md) | Sub-CPU: toggle RF gain mode | setting | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`A`](./subcpu-41.md) | Sub-CPU: demodulation mode A (probably AM) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`a`](./subcpu-61.md) | Sub-CPU: tuner preset a (263550) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`B`](./subcpu-42.md) | Sub-CPU: demodulation mode B (probably FMB) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`b`](./subcpu-62.md) | Sub-CPU: tuner preset b (262550) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`C`](./subcpu-43.md) | Sub-CPU: wide-mode filter table flag | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`D`](./subcpu-44.md) | Sub-CPU: NCO offset (takes four raw bytes) | hazardous ⛔ | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`d`](./subcpu-64.md) | Sub-CPU: dump sample pairs | read-only | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`E`](./subcpu-45.md) | Sub-CPU: test mode A=3 B=0 | hazardous ⛔ | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`e`](./subcpu-65.md) | Sub-CPU: NCO profile e | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`F`](./subcpu-46.md) | Sub-CPU: demodulation mode F (probably FM) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`f`](./subcpu-66.md) | Sub-CPU: NCO profile f | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`G`](./subcpu-47.md) | Sub-CPU: test mode A=2 B=0 | hazardous ⛔ | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`g`](./subcpu-67.md) | Sub-CPU: NCO profile g | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`H`](./subcpu-48.md) | Sub-CPU: test mode A=1 B=0 | hazardous ⛔ | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`h`](./subcpu-68.md) | Sub-CPU: dump h tables (USB) or NCO 2.400 MHz profile 0 (UART) | setting | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`I`](./subcpu-49.md) | Sub-CPU: test mode A=0 B=0 | hazardous ⛔ | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`i`](./subcpu-69.md) | Sub-CPU: NCO profile i | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`J`](./subcpu-4a.md) | Sub-CPU: test mode A=0 B=1 | hazardous ⛔ | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`j`](./subcpu-6a.md) | Sub-CPU: NCO profile j | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`K`](./subcpu-4b.md) | Sub-CPU: test mode A=0 B=2 | hazardous ⛔ | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`k`](./subcpu-6b.md) | Sub-CPU: NCO profile k | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`L`](./subcpu-4c.md) | Sub-CPU: test mode A=0 B=3 | hazardous ⛔ | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`l`](./subcpu-6c.md) | Sub-CPU: dump FFT tables (USB) or NCO 1.830 MHz profile 2 (UART) | setting | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`M`](./subcpu-4d.md) | Sub-CPU: model name | read-only | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`m`](./subcpu-6d.md) | Sub-CPU: dump DSP buffer m | read-only | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`N`](./subcpu-4e.md) | Sub-CPU: demodulation mode N (probably NFM) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`O`](./subcpu-4f.md) | Sub-CPU: FFT length flag 1 | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`o`](./subcpu-6f.md) | Sub-CPU: dump raw ADC samples | read-only | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`P`](./subcpu-50.md) | Sub-CPU: GPIO1[13] high | setting ⛔ | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`p`](./subcpu-70.md) | Sub-CPU: GPIO1[13] low | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`Q`](./subcpu-51.md) | Sub-CPU: FFT length flag 0 | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`q`](./subcpu-71.md) | Sub-CPU: dump DSP buffer q | read-only | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`R`](./subcpu-52.md) | Sub-CPU: tune the R840 to a value (sub 1.03.15) | hazardous ⛔ | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`r`](./subcpu-72.md) | Sub-CPU: dump DSP buffer r | read-only | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`S`](./subcpu-53.md) | Sub-CPU: leave test mode | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`s`](./subcpu-73.md) | Sub-CPU: dump six DSP counters | read-only | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`T`](./subcpu-54.md) | Sub-CPU: re-run test-mode setup | hazardous ⛔ | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`t`](./subcpu-74.md) | Sub-CPU: binary sample stream mode 1 | hazardous ⛔ | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`U`](./subcpu-55.md) | Sub-CPU: flash checksum | read-only | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`u`](./subcpu-75.md) | Sub-CPU: binary sample stream mode 2 | hazardous ⛔ | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`V`](./subcpu-56.md) | Sub-CPU: firmware version | read-only | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`v`](./subcpu-76.md) | Sub-CPU: dump DSP buffer v | read-only | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`W`](./subcpu-57.md) | Sub-CPU: demodulation mode W (probably WFM) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`w`](./subcpu-77.md) | Sub-CPU: dump DSP buffer w | read-only | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`X`](./subcpu-58.md) | Sub-CPU: reset DSP tracking state (sub 1.03.15) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`x`](./subcpu-78.md) | Sub-CPU: NCO profile x | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`Z`](./subcpu-5a.md) | Sub-CPU: LPF widening offset (sub 1.03.15) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [`z`](./subcpu-7a.md) | Sub-CPU: dump DSP buffer z | read-only | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [`^`](./subcpu-5e.md) | Sub-CPU: cycle LNA gain 1 | setting | ◔ | · | · | · | · | · | · |  |  |  |  |  |  |  | reported |
| [``](./subcpu-80.md) | Sub-CPU: gain ladder level 0 (byte 0x80) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [``](./subcpu-81.md) | Sub-CPU: gain ladder level 1 (byte 0x81) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [``](./subcpu-82.md) | Sub-CPU: gain ladder level 2 (byte 0x82) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [``](./subcpu-83.md) | Sub-CPU: gain ladder level 3 (byte 0x83) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [``](./subcpu-84.md) | Sub-CPU: gain ladder level 4 (byte 0x84) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [``](./subcpu-85.md) | Sub-CPU: gain ladder level 5 (byte 0x85) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [``](./subcpu-86.md) | Sub-CPU: gain ladder level 6 (byte 0x86) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [``](./subcpu-87.md) | Sub-CPU: gain ladder level 7 (byte 0x87) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [``](./subcpu-88.md) | Sub-CPU: gain ladder level 8 (byte 0x88) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [``](./subcpu-89.md) | Sub-CPU: gain ladder level 9 (byte 0x89) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [``](./subcpu-8a.md) | Sub-CPU: gain ladder level 10 (byte 0x8A) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [``](./subcpu-8b.md) | Sub-CPU: gain ladder level 11 (byte 0x8B) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [``](./subcpu-8c.md) | Sub-CPU: gain ladder level 12 (byte 0x8C) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [``](./subcpu-8d.md) | Sub-CPU: gain ladder level 13 (byte 0x8D) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [``](./subcpu-8e.md) | Sub-CPU: gain ladder level 14 (byte 0x8E) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [``](./subcpu-8f.md) | Sub-CPU: gain ladder level 15 (byte 0x8F) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |
| [``](./subcpu-90.md) | Sub-CPU: gain ladder level 16 (byte 0x90) | setting | ? | · | · | · | · | · | · |  |  |  |  |  |  |  | inferred |

## BCD396T legacy protocol (lineage only)

| Command | Meaning | Effect | SDS100 | SDS150 | SDS200 | BCD436HP | BCD536HP | HP-1 | HP-2 | RC2 | RC200 | RC001 | X36 | PLAN017 | HP1 | BCD396T | Confidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [`ACC`](./ACC.md) | Append Channel | destructive | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`ACT`](./ACT.md) | Append TGID | destructive | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`AGC`](./AGC.md) | Append Channel Group | destructive | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`AGT`](./AGT.md) | Append TGID Group | destructive | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`AGV`](./AGV.md) | Get/Set Auto Gain Control | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`AIR`](./AIR.md) | Get/Set On-Air Clone Settings | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`BAV`](./BAV.md) | Get Battery Voltage | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`BBS`](./BBS.md) | Get/Set Broadcast Screen Band Settings | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`BLT`](./BLT.md) | Get/Set Backlight | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`BSV`](./BSV.md) | Get/Set Battery Save | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`CIN`](./CIN.md) | Get/Set Channel Info | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`CLC`](./CLC.md) | Get/Set Close Call Settings | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`CLR`](./CLR.md) | Clear All Memory | destructive ⛔ | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`CNT`](./CNT.md) | Get/Set LCD Contrast Settings | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`CPS`](./CPS.md) | Copy System | destructive | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`CSG`](./CSG.md) | Get/Set Custom Search Group | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`CSP`](./CSP.md) | Get/Set Custom Search Settings | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`CSY`](./CSY.md) | Create System | destructive | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`DCH`](./DCH.md) | Delete Channel | destructive ⛔ | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`DGR`](./DGR.md) | Delete Group | destructive ⛔ | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`DSY`](./DSY.md) | Delete System | destructive ⛔ | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`FWD`](./FWD.md) | Get Fwd Index | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`GID`](./GID.md) | Get Current Talkgroup ID Status | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`GIN`](./GIN.md) | Get/Set Group Info | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`GLF`](./GLF.md) | Get Global Lockout Frequency | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`GLI`](./GLI.md) | Get Lockout TGID (for RVW L/O ID) | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`KBP`](./KBP.md) | Get/Set Key Beep | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`LOF`](./LOF.md) | Lockout Frequency | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`LOI`](./LOI.md) | Lockout ID (TGID) | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`MEM`](./MEM.md) | Get Memory Used | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`OMS`](./OMS.md) | Get/Set Opening Message | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`P25`](./P25.md) | Get/Set APCO Data Settings | setting | · | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`PRI`](./PRI.md) | Get/Set Priority Mode | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`QGL`](./QGL.md) | Get/Set Group Quick Lockout | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`QSL`](./QSL.md) | Get/Set System Quick Lockout | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`REV`](./REV.md) | Get Rev Index | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`RMB`](./RMB.md) | Get Remains of Memory Block | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`SCO`](./SCO.md) | Get/Set Search/Close Call Settings | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`SCT`](./SCT.md) | Get System Count | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`SIH`](./SIH.md) | Get System Index Head | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`SIN`](./SIN.md) | Get/Set System Info | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`SIT`](./SIT.md) | Get System Index Tail | read-only | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`SSP`](./SSP.md) | Get/Set Service Search Settings | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`TFQ`](./TFQ.md) | Get/Set Trunk Frequency Info | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`TIN`](./TIN.md) | Get/Set TGID Info | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`TON`](./TON.md) | Get/Set Tone-Out Settings | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`TRN`](./TRN.md) | Get/Set Trunk Info | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`ULF`](./ULF.md) | Unlock Global L/O | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`ULI`](./ULI.md) | Unlock TGID (for RVW L/O ID) | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
| [`WXS`](./WXS.md) | Get/Set Weather Setting | setting | × | · | · | · | · | · | · |  |  |  |  |  |  | 7.13 | documented |
