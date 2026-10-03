# `NXT` — Move forward from a target

Steps forward one to eight places through systems, departments, sites, channels, search frequencies, weather and tone-out channels, CC hits or recording files, named by a target keyword and its options.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | documented |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05, PLAN017 0.17 |
| Effect (worst form) | reversible |
| Reply classes seen | `CMD,OK`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  | [RC2 p.5]. Firmware 1.03.01 answered all 27 V0.01 commands [RESEARCH sources/rbn-sieve-fw10301.json]; no NXT exchange captured on 1.23.15 |
| SDS150 | ◔ reported |  | Listed as a known command by radiocli on 1.00.37 [WEB radiocli protocol.md] |
| SDS200 | ◔ reported |  | sdsctl exposes NXT and PRV as typed operations on the SDS200 and calls them replay-tested but awaiting hardware smoke tests [SDSCTL supported-models.md]; its browser resolves the current SYS, DEPT, SITE, TGID or CFREQ index before sending [SDSCTL web-dashboard.md] |
| BCD436HP | ◐ documented |  | [X36 p.5]; the RH-536HP client sends it for mouse-wheel scrolling [RH536 Form2.cs] |
| BCD536HP | ◐ documented |  | [X36 p.5] [RH536 Form2.cs] |

## Forms

### `NXT,<target>,<option1>,<option2>,<count>` (step)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `target` | enum → enums.navTargets | required | tkw from the target sheet; valid for NXT/PRV: SYS, DEPT, SITE, CFREQ, TGID, STGID, CC, WX, FTO, SWS_FREQ, CCHIT, CS_FREQ, QS_FREQ, RPTR_FREQ, IREC_FILE (first cell blank), UREC_FILE [RC2 p.14] |
| `option1` | string | required | xxx1: the object's Index (SYS, DEPT, SITE, CFREQ, TGID, WX, FTO, CCHIT, UREC_FILE), the TGID (STGID), a frequency in 100 Hz units (SWS_FREQ, CS_FREQ, QS_FREQ, RPTR_FREQ) or empty (CC) [RC2 p.14]. Send the field even when empty |
| `option2` | string | required | xxx2: parent system Index for DEPT, site Index for STGID, parent department Index for SWS_FREQ, parent bank Index for CS_FREQ, otherwise empty [RC2 p.14]. Send the comma even when the value is empty; a missing field gives a bare ERR on the SDS100, as measured for HLD [RADIO 2026-10-01] |
| `count` | int 1–8 | required | COUNT, the number of places to move [RC2 pp.5-6] [X36 p.5] |

Reply: `NXT,OK`

- Invalid targets for stepping: FL, SFREQ, ATGID, AFREQ, CS_BANK, UREC_FOLDER (cannot select a folder), TRN_DISCOV, CNV_DISCOV; BAND_SCOPE is struck through in every SDS version [RC2 p.14].
- In Repeater Find mode NXT, PRV and HLD cancel Repeater Find and return to the previous Custom Search, Quick Search or Close Call mode [RC2 p.14] [X36 p.14].
- The virtual Unknown department of ID Search can be stepped and needs its parent system index; real departments accept blank or the system index in option2 [RC2 p.14].

## History

- **X36 1.05**: Command no. 7 of the BCDx36HP spec, with the same target sheet (BAND_SCOPE included) [X36 pp.3, 5, 14]; no x36 history line mentions it, so present since 1.00 (inferred) [X36 p.2].
- **RC001 0.01**: Carried into the SDS spec unchanged; the BAND_SCOPE target is struck through [RC001 pp.5, 13].
- **RC2 2.00**: Unchanged; BAND_SCOPE still struck through and shaded [RC2 pp.5, 14].

## Timing

- Not measured on the owner's radio. GSI lags the screen by about 1.5 s after a position change on the SDS100, so confirm with STS at once or GSI later [RF sds100-behavior.md].

## Errata

- The IREC_FILE row's NXT/PRV first cell is blank in every SDS and x36 version, so stepping through replay files is undefined [RC2 p.14] [RC200 p.13] [RC001 p.13] [X36 p.14].
- The spec limits COUNT to 1-8 [RC2 pp.5-6], but Uniden's RH-536HP client clamps its mouse-wheel count at 16 [RH536 Form2.cs]; what the radio does with 9-16 is untested.
- The reply line is printed with a (2) label and a bare \r, unlike the (1) and [\r] used elsewhere; editorial [RC2 p.5].

## Notes

- Indexes are the RAM handles GLT and GSI report; they change whenever MonitorList DB_Counter changes [RC2 pp.15, 27].
- Other clients: Uniden's RH-536HP builds NXT,<type>,<x1>,<x2>,<count> keeping empty fields, taking x1 from the GSI element's Index, the TGID for STGID, or a frequency for CS_FREQ, QS_FREQ and SWS_FREQ, and x2 from the parent element's Index [RH536 Form2.cs] [RH536 RemoteCommand.cs]. sdsctl never accepts raw targets from its browser and resolves the current selection from GSI first [SDSCTL web-dashboard.md].
- Confirm the move with GSI; NXT,OK proves only the field count on the SDS100 [RADIO 2026-09-29].

## Sources

- RC2 p.5
- RC2 p.6
- RC2 p.14
- RC200 p.5
- RC200 p.13
- RC001 p.5
- RC001 p.13
- X36 p.3 (command list)
- X36 p.5
- X36 p.14
- PLAN017 p.5
- RH536 Form2.cs
- RH536 RemoteCommand.cs
- SDSCTL 2026-10-03/sds200-0.30.0/sds200-0.30.0/docs/supported-models.md
- SDSCTL 2026-10-03/sds200-0.30.0/sds200-0.30.0/docs/web-dashboard.md
- RESEARCH sources/rbn-sieve-fw10301.json
- RESEARCH sources/sds100-observed.json
- RF docs/live/sds100-behavior.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
