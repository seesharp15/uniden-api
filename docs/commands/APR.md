# `APR` — Analyze pause/resume

Pauses or resumes a running analysis; one command serves both directions and nothing reports which state it is in.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | documented |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05 |
| Effect (worst form) | reversible |
| Reply classes seen | `CMD,OK` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  | The owner's service pauses analyses with it before leaving them (0.10 s to scanning afterwards), but the raw APR exchange was never logged; a 2018 report has APR,1 stopping an AST,, stream. |
| SDS150 | ◐ documented |  | RC2 p.34; radiocli lists the form. |
| SDS200 | ◐ documented |  | RC200 p.32; sdsctl implements the combined form with an exact APR,OK acknowledgement, fixture-tested only (SDSCTL docs/advanced-protocol-research.md). |
| BCD436HP | ◐ documented |  | X36 p.33. |
| BCD536HP | ◐ documented |  | X36 p.33. |

## Forms

### `APR,<analysis_mode>` (toggle)

Effect: **reversible**. Requires: analysis-running

| Field | Shape | | Meaning |
|---|---|---|---|
| `analysis_mode` | enum {SYSTEM_STATUS, RF_POWER_PLOT, CURRENT_ACTIVITY, LCN_MONITOR, ACTIVITY_LOG, RAW_DATA_OUTPUT} | required | The six modes the APR page lists; LCN_FINDER and BAND_SCOPE are not among them [RC2 p.34]. The full mode set is enums.analysisModes. |

Reply: `APR,OK`

- No state flag and no state query: the title 'Pauze/Resume' and the single form imply a toggle (inferred). Do not retry automatically; a repeated send presumably undoes the first [RC2 p.34].
- For RAW_DATA_OUTPUT the spec requires this pause before any other remote command is sent [RC2 p.33].

## History

- **X36 1.05**: Same six modes (p.33).
- **RC001 0.01**: Command page present (p.10); the detail page is lost with the truncated PDF (p.34).
- **RC200 1.02**: Detail page present (p.32).
- **RC2 2.00**: Unchanged (pp.9, 34).

## Timing

- From a paused analysis the owner's service returned the SDS100 to scanning in 0.10 s (the exit step, not APR itself) [RESEARCH ../NEXT.md].

## Errata

- No pause/resume state parameter, no state query and no error reply are documented in any version [X36 p.33; RC2 p.34]; the toggle reading is an inference from the title.
- LCN_FINDER and BAND_SCOPE are missing from the list while the two SDS100-removed modes RF_POWER_PLOT and RAW_DATA_OUTPUT remain [RC2 p.34].
- Reported (SDS100, 2018 firmware): APR,1, which is not a mode name, was accepted and stopped the empty-mode AST,, stream, which suggests the argument is not checked (inferred) [WEB forum p2].
- V0.01's APR detail page is lost [RC001 p.34].

## Notes

- Pausing RAW_DATA_OUTPUT is also when a client should turn off any binary decoding it enabled; samples stop but the mode is still active [RESEARCH ../docs/analysis.md].
- To end an analysis rather than pause it: JPM,SCN_MODE,4294967295 or soft key 1 (KEY,A,P), which is the only exit for LCN_FINDER [RESEARCH ../docs/analysis.md].
- Open: the reply to APR with no analysis running, with a mode that is not running, or with a bad argument (experiment in hub answer Q-serial-0557).

## Sources

- RC2 p.9
- RC200 p.9
- RC001 p.10
- X36 p.9
- RESEARCH ../NEXT.md
- RESEARCH ../docs/analysis.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p2.html
- SDSCTL docs/advanced-protocol-research.md
- RESEARCH hub/answers/serial-b.md (Q-serial-0557)
