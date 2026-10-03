# `AST` — Analyze start

Starts one of eight analysis modes on a site or frequency; three push AST XML documents, one pushes text lines, one pushes binary samples, two only acknowledge and report through ScannerInfo, and three are marked removed on the SDS100.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | measured |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05 |
| Effect (worst form) | reversible |
| Hazard | streams-until-stopped |
| Reply classes seen | `CMD,OK`, `xml`, `data`, `binary`, `CMD,ERR`, `NG` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | CURRENT_ACTIVITY streams about 5 documents per second; SYSTEM_STATUS pushes nothing; LCN_FINDER was refused once. Band Scope, Raw Data Output and RF Power Plot are documented as removed and answered AST,ERR in 2018. |
| SDS150 | ◐ documented |  | RC2 pp.28-34 cover the SDS150; radiocli describes the modes from the spec and says the SDS200 accepts wider band-scope spans than this model, without a capture. |
| SDS200 | ◐ documented |  | RC200 pp.26-32; sdsctl implements CURRENT_ACTIVITY and LCN_MONITOR starts and AST XML framing from the spec with synthetic fixtures, no physical claim (SDSCTL docs/advanced-protocol-research.md). Whether the three removed modes exist on the SDS200 is not stated anywhere. |
| BCD436HP | ◔ reported | unknown | X36 pp.28-33; in 2018 AST,BAND_SCOPE on a BCD436HP answered AST,OK but produced no output (WEB forum p2). |
| BCD536HP | ◐ documented |  | X36 pp.28-33. |

## Forms

### `AST,CURRENT_ACTIVITY,<site_index>` (current-activity)

Effect: **reversible**. Requires: scan-mode, site-enabled

| Field | Shape | | Meaning |
|---|---|---|---|
| `mode` | enum → enums.analysisModes | required |  |
| `site_index` | index | required |  |

Reply: `AST,<XML>, then <AST> with one <CurrentActivity LCN Freq SystemID SiteID TgidType/> or <CurrentActivity LCN Freq TGID UnitID MOD TgidType/> per logical channel, pushed about every 200 ms` (XML document AST)

- About 5 documents per second on the SDS100 1.23.15. The frame carries no mode token; the child element name identifies the stream.

### `AST,LCN_MONITOR,<site_index>` (lcn-monitor)

Effect: **reversible**. Requires: scan-mode, site-enabled

| Field | Shape | | Meaning |
|---|---|---|---|
| `mode` | enum → enums.analysisModes | required |  |
| `site_index` | index | required |  |

Reply: `AST,<XML>, then <AST> with one <LcnMonitor LCN Freq ReceiveStaus/> per channel, pushed every second` (XML document AST)

- ReceiveStaus is the radio's spelling as printed; value 1 or 0 [RC2 p.28].

### `AST,ACTIVITY_LOG,<site_index>` (activity-log)

Effect: **reversible**. Requires: scan-mode, site-enabled

| Field | Shape | | Meaning |
|---|---|---|---|
| `mode` | enum → enums.analysisModes | required |  |
| `site_index` | index | required |  |

Reply: `AST,ACTIVITY_LOG,<time>,<data>,<message>,<description1>,...,<descriptionN>`

Reply: `NG`

### `AST,LCN_FINDER,<site_index>` (lcn-finder)

Effect: **reversible**. Requires: scan-mode, site-enabled

| Field | Shape | | Meaning |
|---|---|---|---|
| `mode` | enum → enums.analysisModes | required |  |
| `site_index` | index | required |  |

Reply: `AST,<XML>, then <AST> with <LcnFinder Freq AccuracyStatus/> rows and a <LcnFinder Condition="Searching|All Lcn Found"/>, pushed every 500 ms` (XML document AST)

Reply: `AST,ERR`

- Not an APR mode; leave it by changing mode or pressing soft key 1 [RC2 p.34]. The front panel offers LCN Finder for EDACS, LTR, MotoTRBO and DMR Tier III systems [MAN p.53].

### `AST,SYSTEM_STATUS,<site_index>` (system-status)

Effect: **reversible**. Requires: scan-mode, site-enabled

| Field | Shape | | Meaning |
|---|---|---|---|
| `mode` | enum → enums.analysisModes | required |  |
| `site_index` | index | required |  |

Reply: `AST,OK`

- 0 pushed frames in 299 samples on the SDS100 1.23.15, started from the front panel or over serial; GSI's Mode stayed Trunk Scan with V_Screen analyze_system_status.

### `AST,BAND_SCOPE,<center>,<span>,<step>,<modulation>` (band-scope)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `mode` | enum → enums.analysisModes | required |  |
| `center` | freq-hz 250000–13000000 | required | 100 Hz units, 25-1300 MHz (inferred from the AVD example and V0.01's BandScope labels). |
| `span` | int {200, 400, 600, 800, 1000, 2000, 4000, 6000, 8000, 10000, 20000, 40000, 60000, 80000, 100000, 200000} | required | kHz (inferred: V0.01's BandScope.Span labels the same series 0.2-200 MHz) [RC001 p.24]. |
| `step` | int {500, 625, 750, 833, 1000, 1500, 2000, 2500, 5000, 10000} | required | 10 Hz units (inferred): 833 is 8.33 kHz, the series V0.01 labels 5 kHz-100 kHz [RC001 p.24]. |
| `modulation` | enum {Auto, AM, NFM, FM, WFM, FMB} | required |  |

Reply: `AST,BAND_SCOPE,<frequency>,<rssi_level>`

Reply: `AST,ERR`

- Marked 'Removed in SDS100' in every SDS version [RC001 p.34; RC200 pp.30-31; RC2 pp.32-33]; BAND_SCOPE is also a struck HLD/NXT/PRV target [RC2 p.14].

### `AST,RAW_DATA_OUTPUT,<frequency>,<modulation>,<filter>,<global_attenuator>` (raw-data-output)

Effect: **reversible**. Requires: usb-serial-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `mode` | enum → enums.analysisModes | required |  |
| `frequency` | freq-hz 250000–13000000 | required | 100 Hz units (inferred). |
| `modulation` | enum {Auto, AM, NFM, FM, WFM, FMB} | required |  |
| `filter` | enum {0, 1} | required | 1 On, 0 Off. |
| `global_attenuator` | enum {0, 1} | required | 1 On, 0 Off. |

Reply: `binary discriminator samples, 10-bit signed, each split into a high byte 100bbbbb and a low byte 000bbbbb` (binary, undefined bytes)

- Marked 'Removed in SDS100' [RC200 p.31; RC2 p.33]. Low bytes can equal CR or LF, so a line reader cannot decode the stream.

### `AST,RF_POWER_PLOT,<frequency>,<modulation>,<sampling_rate>` (rf-power-plot)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `mode` | enum → enums.analysisModes | required |  |
| `frequency` | freq-hz 250000–13000000 | required |  |
| `modulation` | enum {Auto, AM, NFM, FM, WFM, FMB} | required |  |
| `sampling_rate` | enum {100, 200, 400, 800} | required | Milliseconds; ScannerInfo RfPowerPlot SampleRate prints them as 100ms-800ms [RC2 pp.22, 33]. |

Reply: `AST,OK`

Reply: `AST,ERR`

- Marked 'Removed in SDS100' [RC200 pp.31-32; RC2 pp.33-34], yet still listed under APR [RC2 p.34].

### `AST,,` (empty-mode)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `mode` | string | required | Empty (or 'nearly anything', per the reporter). |

Reply: `AST,<XML>, then an empty <AST> containing only <Footer No="1" EOT="1"/>, repeated until APR,1 or the mode is left` (XML document AST)

- Undocumented behaviour; recorded so a stray AST with an empty mode is recognised [WEB forum p2].

## History

- **X36 1.01-1.05**: Activity Log added in 1.01, EDACS TGID format changed in 1.03, DMR/MotoTRBO messages added in 1.04, NXDN in 1.05 (p.2). X36 1.05 documents all eight modes without any 'removed' overlay (pp.28-33); the x36 also has BFH for Band Scope frequency hold (p.10).
- **RC001 0.01**: Band Scope carries the 'Removed in SDS100' overlay on the last page before the PDF is cut off (p.34); the ScannerInfo matrix strikes RfPowerPlot and BandScope (p.18).
- **RC200 1.02**: Band Scope, Raw Data Output and RF Power Plot all overlaid 'Removed in SDS100' (pp.30-32).
- **RC2 2.00**: Unchanged (pp.9, 28-34).

## Timing

- Documented cadences: CURRENT_ACTIVITY 200 ms, LCN_MONITOR 1 s, LCN_FINDER 500 ms, BAND_SCOPE 10 ms, ACTIVITY_LOG per event [RC2 pp.28-33]. Measured: CURRENT_ACTIVITY about 5 documents per second on the SDS100 1.23.15.
- A 32-channel CurrentActivity document is about 2.9 KB, so 200 ms cadence is about 14.7 KB/s, above a 115200 8N1 line; over USB CDC the baud is not enforced (computed from the printed samples, not measured) [RESEARCH ../docs/analysis.md].
- Leaving a paused analysis for scanning took 0.10 s through the owner's service [RESEARCH ../NEXT.md].

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-29 | SDS100 1.23.15 | `AST,CURRENT_ACTIVITY,<site_index>` | `AST,<XML>, documents with <CurrentActivity> rows, about 5 per second` | A real run kept frames=11, snapshots=11, stream_frames=12; an analysis started on the front panel folds in the same way (frames=77). From session transcripts, to re-check. (RESEARCH sources/sds100-observed.json) |
| 2026-09-29 | SDS100 1.23.15 | `AST,SYSTEM_STATUS,<site_index> (and the same from the front panel)` | `0 pushed frames in 299 samples` | GSI Mode stayed Trunk Scan with V_Screen analyze_system_status; the SystemStatus element was not checked. Firmware 1.23.20 later fixed 'NAC not being activated in System Status'. (RESEARCH sources/sds100-observed.json) |
| 2026-09-28 | SDS100 1.23.15 | `AST,LCN_FINDER,<site_index> (a site whose LCNs the radio already had)` | `AST,ERR` | The radio refusing, not a client fault; the conditions are undocumented. LCN Finder exists to find unknown LCNs, so a site that has them, or a system type the firmware does not offer it for, is refused (inferred). (RESEARCH ../NEXT.md) |
| 2026-09-28 | SDS100 1.23.15 | `GSI during any analysis` | `V_Screen="analyze" with no MonitorList, System, Department or Site, through the pause as well` | Why the owner's service retains those names flagged stale instead of recomputing them. (RESEARCH ../NEXT.md) |
| 2026-09-28 | SDS100 1.23.15 | `KEY,A,P (soft key 1) during an analysis` | `KEY,OK; the radio returned to scanning` | The only exit found for LCN_FINDER, which APR does not list; observed behaviour, not documented. (RESEARCH ../docs/analysis.md) |

## Errata

- There is no stop form in any version: APR pauses six modes, LCN_FINDER and BAND_SCOPE must be left by changing mode or pressing a key [RC2 p.34].
- Band Scope span and step units are unlabelled; V0.01's BandScope.Span (0.2-200 MHz) and BandScopeRange.Step (5 kHz-100 kHz) label the same series, so span is kHz and step is 10 Hz units, and '833' is 8.33 kHz [RC001 p.24; RC2 p.33] (strong inference; the ScannerInfo '833kHz' step is the same typo).
- The printed CurrentActivity example misspells its last row's attribute as Tgidype and the LcnMonitor example writes 'Freq = ' with spaces; LCN Finder rows lack their closing '/>' [RC2 pp.28, 32]. Parse real XML; do not repair the examples.
- Band Scope is described both as 'every time the frequency is changed' and 'sent in 10ms interval' [RC2 pp.32-33].
- The P25 Activity Log table prints identifier-update fields on the time-and-date message row, which should have none [RC2 p.30].
- The x36 spec is the only version without the 'Removed in SDS100' overlays; SDS100 removal of Band Scope, Raw Data and RF Power Plot was a day-one decision in V0.01, not a later change [X36 pp.28-33; RC001 p.34; RESEARCH hub/notes/rc-vs-existing-docs.md]. Whether the SDS200 or SDS150 keep them is not stated anywhere.
- Community (2018, firmware 1.02.03): AST works only with two arguments and only CURRENT_ACTIVITY, LCN_MONITOR, ACTIVITY_LOG, LCN_FINDER and SYSTEM_STATUS are valid; AST,BAND_SCOPE and AST,RF_POWER_PLOT answered AST,ERR on the SDS100 [WEB forum p2].

## Notes

- Before any site-based mode go to Scan Mode so the HPDB data is loaded, and the site must be enabled for scanning [RC2 pp.28, 31-32; WEB forum p2]. Take the site Index from GLT,SITE or GSI.
- Replies are matched by command name only: while a stream runs, the next stream frame satisfies any wait for an AST acknowledgement, so start SYSTEM_STATUS or RF_POWER_PLOT only after pausing or leaving another analysis [RESEARCH ../docs/analysis.md].
- The ScannerInfo Analyze element (Msg1, Msg2, SystemName, SiteName, Att) accompanies LCN Finder, Current Activity, LCN Monitor and Activity Log; SystemStatus and RfPowerPlot carry the two acknowledge-only modes' data [RC2 pp.22-23].
- Analyze has no MNU entry point and is hidden from MSI; the SDS100 front panel offers only System Status and LCN Finder [RC2 p.9; MAN pp.53-54].
- LCN Finder is statistical: it can make false finds on busy sites, resets if the control channel is lost for more than 10 s, needs voice traffic, and saving overwrites existing LCNs; run it several times [MARKS SDS_100_200#Using Analyze; MAN p.54].
- Open: the exact LCN_FINDER refusal conditions (experiment in hub answer Q-serial-0535: P25, EDACS/LTR with and without LCNs, DMR Tier III); whether SYSTEM_STATUS fills the SystemStatus element on 1.23.15 (Q-serial-0538); whether the SDS200 or SDS150 accept the three removed modes.

## Sources

- RC2 p.9
- RC200 p.9
- RC001 p.10
- X36 p.9
- RADIO 2026-09-29 fw 1.23.15 (sds100-observed.json#AST)
- RESEARCH ../NEXT.md
- RESEARCH ../docs/analysis.md
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- RESEARCH hub/notes/rc-version-diffs.md
- RESEARCH hub/notes/rc-vs-existing-docs.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p2.html
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB uniden-info/BCDx36HP_MenuTreeSpecification_V1_07.pdf
- WEB uniden-info/SDS100FirmwareUpdate.html
- SDSCTL docs/advanced-protocol-research.md
- MAN p.53
- MARKS SDS_100_200#Using Analyze
