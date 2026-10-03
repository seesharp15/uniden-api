# `HLD` — Hold a selected object

Holds on a system, department, site, channel, TGID, search frequency, weather or tone-out channel, CC hit or recording file; no release form exists, and both option fields must be sent.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | measured |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05, PLAN017 0.17 |
| Effect (worst form) | reversible |
| Reply classes seen | `CMD,OK`, `ERR`, `CMD,ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | HLD,CFREQ,107, answered HLD,OK and GSI showed Scan Hold with Hold=On; the three-field form got a bare ERR [RADIO 2026-10-01] |
| SDS150 | ◔ reported |  | Bare HLD answers HLD,ERR (known command, bad arguments); JPM,SCN_MODE,4294967295 is what released a hold there [WEB radiocli protocol.md] |
| SDS200 | ◔ reported |  | sdsctl exposes HLD as a typed operation, replay-tested, hardware smoke pending; its verified hold gestures on 1.26.01 use KEY instead [SDSCTL supported-models.md] [SDSCTL daemon-runtime.md] |
| BCD436HP | ◐ documented |  | [X36 p.7]; the RH-536HP client sends HLD [RH536 RemoteCommand.cs] |
| BCD536HP | ◐ documented |  | [X36 p.7] [RH536 RemoteCommand.cs] |

## Forms

### `HLD,<target>,<option1>,<option2>` (hold)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `target` | enum → enums.holdTargets | required | tkw; valid for HLD: SYS, DEPT, SITE, CFREQ, TGID, STGID, CC, WX, FTO, SWS_FREQ, CCHIT, CS_FREQ, QS_FREQ, RPTR_FREQ, IREC_FILE, UREC_FILE [RC2 p.14] |
| `option1` | string | required | xxx1: the object's Index (SYS, DEPT, SITE, CFREQ, TGID, WX, FTO, CCHIT, IREC_FILE, UREC_FILE), the TGID (STGID), a frequency in 100 Hz units (SWS_FREQ, CS_FREQ, QS_FREQ, RPTR_FREQ) or empty (CC) [RC2 p.14] |
| `option2` | string | required | xxx2: parent system Index for DEPT, site Index for STGID, parent department Index for SWS_FREQ, parent bank Index for CS_FREQ, otherwise empty [RC2 p.14]. The comma must be present even when empty: HLD,CFREQ,107 got a bare ERR and HLD,CFREQ,107, got HLD,OK on the SDS100 [RADIO 2026-10-01] |

Reply: `HLD,OK`

Reply: `ERR`

Reply: `HLD,ERR`

- Cannot hold a favorites list or a site frequency [RC2 p.7]; also invalid for ATGID, AFREQ, CS_BANK, UREC_FOLDER, TRN_DISCOV and CNV_DISCOV; BAND_SCOPE is struck through [RC2 p.14].
- In Repeater Find mode HLD cancels Repeater Find and returns to the previous search mode instead of holding [RC2 p.14] [X36 p.14].
- The virtual Unknown department of ID Search can be held and needs its parent system index [RC2 p.14].
- No release form in any version [RC2 p.7]. Release with the matching soft key (A system, B department, C channel, F then B site) or by resuming scanning; on the SDS150 JPM,SCN_MODE,4294967295 released a hold [RF sds100-behavior.md] [SDSCTL daemon-runtime.md] [WEB radiocli protocol.md].

## History

- **X36 1.05**: Command no. 15 of the BCDx36HP spec: HLD,[tkw],[xxx1],[xxx2] with the prose limited to system, department and channel and the target sheet listing many more; BAND_SCOPE still a plain row [X36 pp.3, 7, 14]. Present since 1.00 (inferred from the x36 history) [X36 p.2].
- **RC001 0.01**: Carried into the SDS spec unchanged; BAND_SCOPE struck through on the target sheet [RC001 pp.7-8, 13].
- **RC2 2.00**: Unchanged [RC2 pp.7, 14].

## Timing

- Engaging a hold confirmed in 0.25 s; releasing a system hold took 2.06 s, which is why the confirmation window had to outlast 1.5 s (SDS100 1.23.15) [RESEARCH ../NEXT.md].
- A channel hold on a trunked system through its own endpoint engaged and confirmed in 0.03 s and released in 0.25 s, the mode going Trunk Scan to Trunk Scan Hold and back [RESEARCH ../NEXT.md].
- GSI lags the screen by about 1.5 s after a hold; a System Hold On or Site Hold On popup shows for about 2 s and swallows a key pressed meanwhile [RF sds100-behavior.md].
- sdsctl allows its SDS200 hold-state operation up to 4 s, against 2 s for other controls, to cover the measured SDS200 settle time [SDSCTL daemon-runtime.md].

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-10-01 | SDS100 1.23.15 | `HLD,CFREQ,107` | `ERR` | Three fields: wrong field count, so a bare ERR under the SDS100's field-count rule. (RESEARCH sources/sds100-observed.json) |
| 2026-10-01 | SDS100 1.23.15 | `HLD,CFREQ,107,` | `HLD,OK; GSI then showed Scan Hold on the channel with Hold=On` | Both option fields present, the second empty. 107 is a Channel Index from GLT. (RESEARCH sources/sds100-observed.json) |
| 2026-09-28 | SDS100 1.23.15 | `system hold, then its release` | `Mode stayed Scan Mode with Hold=On on the System element; engage confirmed in 0.25 s, release in 2.06 s` | A hold must be read from the elements' Hold attributes, not from the Mode string. (RESEARCH ../NEXT.md) |
| 2026-09-28 | SDS100 1.23.15 | `channel hold on a conventional and on a trunked system` | `Mode became Scan Hold (conventional) or Trunk Scan Hold (trunked); Trunk Scan Hold is not in the spec's p.19 Mode list` | Match a Mode ending in Hold, or the Hold attributes, never a fixed list. (RESEARCH ../NEXT.md) |
| 2026-09-29 | SDS100 1.23.15 | `KEY,B,P to release a department hold` | `KEY,OK, but the Department element still reported Hold=On` | Issue #25. A key release is not confirmation; read the state back. (RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md) |

## Errata

- The prose says HLD holds a system, department or channel, while the target sheet also allows sites, TGIDs, search and Close Call frequencies, weather and tone-out channels, CC hits and recording files [RC2 pp.7, 14] [X36 pp.7, 14]. Follow the sheet.
- No release form in any SDS or x36 version [RC2 p.7] [X36 p.7]; do not invent one.
- Uniden's RH-536HP client drops a null second option and sends HLD,<type>,<x1> [RH536 RemoteCommand.cs]; that form gets a bare ERR on the SDS100 [RADIO 2026-10-01].
- The ScannerInfo Mode list omits Trunk Scan Hold, which the SDS100 reports for a channel hold on a trunked system [RESEARCH ../NEXT.md] [RC2 p.19].

## Notes

- Indexes are the RAM handles GLT and GSI report and are invalid once MonitorList DB_Counter changes [RC2 pp.15, 27].
- Holds are saved on a clean or user reboot but not after a crash reboot, per a Uniden staff post; re-read GSI after any reboot [WEB radioreference-forums/debug-file-strange-issue-374761-p1.html].
- Whether a repeated HLD on an already held object toggles or does nothing is untested.
- Other clients: sdsctl reads GSI first, no-ops when the state already matches, and otherwise sends its verified KEY gestures rather than HLD [SDSCTL daemon-runtime.md]; the RH-536HP client sends HLD from its display [RH536 RemoteCommand.cs].
- Whether HLD answers NG inside a menu or in program mode is unrecorded; the quick-key commands answer NG in a menu [RADIO 2026-09-29].

## Sources

- RC2 p.7
- RC2 p.14
- RC200 p.7
- RC200 p.13
- RC001 p.7
- RC001 p.8
- RC001 p.13
- X36 p.3 (command list)
- X36 p.7
- X36 p.14
- PLAN017 p.7
- RADIO 2026-10-01 fw 1.23.15
- RADIO 2026-09-28 fw 1.23.15
- RESEARCH sources/sds100-observed.json
- RESEARCH ../NEXT.md
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- RF docs/live/sds100-behavior.md
- RH536 RemoteCommand.cs
- SDSCTL 2026-10-03/sds200-0.30.0/sds200-0.30.0/docs/supported-models.md
- SDSCTL 2026-10-03/sds200-0.30.0/sds200-0.30.0/docs/daemon-runtime.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB radioreference-forums/debug-file-strange-issue-374761-p1.html
