# `GSI` — Get scanner information

Returns one ScannerInfo XML document describing the radio's mode, screen, current objects and properties.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | measured |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05 |
| Effect (worst form) | read-only |
| Reply classes seen | `xml` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | Hundreds of reads; 22.8 ms median. |
| SDS150 | ◔ reported | 1.00.37 | radiocli sustained 81 documents per second; extra Mode value Remote Mode after PRG. |
| SDS200 | ◔ reported | 1.26.01 | sdsctl reads it over USB and UDP; the Battery attribute is optional and often absent (SDSCTL docs/supported-models.md). Third-party streamers poll it every 1.5 s over UDP (WEB Shuster-Labs readme). |
| BCD436HP | ◐ documented |  | X36 pp.7, 15-23; Uniden's RH-536HP client parses the same document from PSI. |
| BCD536HP | ◐ documented |  | X36 pp.7, 15-23. |

## Forms

### `GSI` (get)

Effect: **read-only**

Reply: `GSI,<XML>, followed by the ScannerInfo document` (XML document ScannerInfo)

- Answers in every mode seen so far, including menus (Mode 'Menu tree', V_Screen menu_selection), analysis screens, replay and program mode [RESEARCH ../NEXT.md; WEB radiocli protocol].
- Read until </ScannerInfo> and CR; the example omits the closing tag [RC2 p.17].

## History

- **X36 1.05**: Same description (pp.7, 15); element matrix has the band_scope column and RfPowerPlot/BandScope/BandScopeRange rows (p.17); DMR and NXDN attributes added in 1.04 and 1.05 (p.2).
- **RC001 0.01**: Matrix strikes the band-scope rows for the SDS100 (p.18); otherwise unchanged (pp.7, 16-28).
- **RC200 1.02**: Waterfall column, WaterfallBand and WaterfallSettings added (pp.17, 22).
- **RC2 2.00**: No change to GSI (pp.7, 17-27).

## Timing

- Round trip: median 22.8 ms
- SDS100 1.23.15: median 22.8 ms over the round-trip measurement set; the owner's library allows 1.5 s of 50 ms polls for a state transition [RESEARCH ../NEXT.md].
- GSI lags the screen by about 1.5 s after a hold or a setting change; read STS to see a key land and GSI later to confirm the state [RF docs/live/sds100-behavior.md].
- A hold engages in 0.25 s; releasing a system hold took 2.06 s [RESEARCH ../NEXT.md].
- SDS150 1.00.37: 81 documents per second sustained; V_Screen reads plain_text for a moment after a command moves the radio, three seconds settles it [WEB radiocli protocol].
- A list load from the monitor menu leaves GSI silent for a minute or two (owner's estimate) [RF docs/live/sds100-behavior.md; RESEARCH sources/sds100-observed.json#MSB].

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `GSI` | `GSI,<XML>, then a ScannerInfo document (shape only; names withheld)` | Median 22.8 ms. 60 reads: MonitorList and System always named; Department reported with Index 4294967295 and no Name in 14 of 60; Site present in 34, never unnamed. (RESEARCH ../NEXT.md) |
| 2026-09-28 | SDS100 1.23.15 | `GSI (during a channel hold)` | `Mode="Scan Hold" on a conventional system, Mode="Trunk Scan Hold" on a trunked one, with Hold="On" on the channel element` | Trunk Scan Hold is not in the p.19 list. A system, department or site hold keeps Mode="Scan Mode" and only sets that element's Hold="On". A trunked channel hold went Trunk Scan to Trunk Scan Hold and back. (RESEARCH ../NEXT.md) |
| 2026-09-28 | SDS100 1.23.15 | `GSI (inside a menu)` | `Mode="Menu tree" V_Screen="menu_selection"; the list, system, department and channel elements are not reported` | A digit key while scanning gives V_Screen="menu_input" (Quick Key Navigation); Property F is absent in a menu. (RESEARCH ../NEXT.md) |
| 2026-09-28 | SDS100 1.23.15 | `GSI (on an analysis screen)` | `V_Screen="analyze" with no MonitorList, System, Department or Site elements, through the pause as well` | During SYSTEM_STATUS the Mode stayed Trunk Scan with V_Screen analyze_system_status. (RESEARCH ../NEXT.md) |
| 2026-09-29 | SDS100 1.23.15 | `GSI (in replay, after KEY,Y)` | `Mode="Audio Replay" with ReplayDescription/ReplayMode Mode="INNER_REC"; P25Status went None, P25P2, Data` | Neither Audio Replay nor INNER_REC is in the spec; it prints only USER_REC. A P25 channel hold also reported a UnitID element and a TGID with Index 4294967295 and no name. (RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md) |

## Reported

Seen by someone else on their hardware, or in notes this project does not treat as a source of truth; not repeated here yet.

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `GSI (after KEY,V and KEY,< / KEY,>)` | `Property Backlight 100 or 0; Property Dir Up or Down about 0.4 s after the knob key` | Property F="On" shows while Func is lit (4 s on the SDS100). Idle is Rssi="-999" Sig="0"; Sig 4-5 at -88 to -96 dBm. From RadioFreq's notes on the same radio; not a source of truth, so reported until repeated here. (RF docs/live/sds100-behavior.md) |

## Errata

- The p.19 Mode and V_Screen lists are examples, not enumerations: Trunk Scan Hold, Remote Mode and Audio Replay occur, and rf_power_plot and waterfall appear only in the p.18 matrix [RC2 pp.18-19; RESEARCH ../NEXT.md; WEB radiocli protocol]. Detect a hold from each element's Hold attribute, or match ' hold' case-insensitively in Mode; never from a fixed list.
- The example's Backlight attribute is missing from the Property dictionary; DispFormat and CC_Counters are listed with no attributes in every version [RC2 pp.17-19; X36 pp.15-19].
- The example pairs Mode 'Trunk Scan Hold' with a Conventional system and prints no closing tag [RC2 p.17].
- Index 4294967295 is both the Full Database's MonitorList Index and the 'unknown' sentinel the radio uses for a Department or TGID it is not naming; carry a retained name only for an element that disappeared, never for one reported unnamed [RESEARCH ../NEXT.md].
- The ReplayMode values seen (INNER_REC) and the UnitID element are undocumented [RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md].
- Mod="WFMB" was seen after QSH on the SDS100; it is in no spec's modulation vocabulary [RESEARCH hub/notes/rc-vs-existing-docs.md].

## Notes

- Element presence by V_Screen, the attribute dictionary and the version differences are in the ScannerInfo dictionary (build/data/xml/ScannerInfo); this record does not repeat them.
- Index handles are assigned when data loads into RAM and are invalid once MonitorList DB_Counter changes (0-65535, wrapping); compare the counter before using a saved Index [RC2 pp.19, 27].
- A system or department hold narrows the sweep without stopping it, so the channel keeps changing under a hold; movement is not evidence of a release [RESEARCH ../NEXT.md].
- A popup takes the next key: System Hold On and similar toasts show for about 2 s and swallow a key pressed meanwhile; wait about 3 s between two presses of a toggle [RF docs/live/sds100-behavior.md].
- On the SDS150 Mute is the best keyup/unkey signal: it follows the carrier, flips in the same document as Rssi, and Sig lags about 170 ms at both ends [WEB radiocli protocol].
- The scanner-manager wiki (SDS100, MAIN 1.26.01) reports GSI,PROP and GSI,FULL working, the latter adding a SAD attribute on <SiteFrequency>; GSI,XML and GSI,RAW ignore their argument; GSI,XML,? gives an unresolved Index view. Not yet measured here.

## Sources

- RC2 p.7
- RC200 p.7
- RC001 p.7
- X36 p.7
- RESEARCH ../NEXT.md
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- RF docs/live/sds100-behavior.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB github/readmes/Shuster-Labs_sds200-broadcastify.README.md
- WEB radioreference-forums/psi-clear-buffer-393843-p1.html
- SDSCTL docs/supported-models.md
- RESEARCH hub/notes/rc-vs-existing-docs.md
- WEB github/disturbedkh_scanner-manager_wiki/RE-Serial-Protocol.md (scanner-manager wiki (fetched 2026-10-04; SDS100 MAIN 1.26.01, SUB 1.03.15))
