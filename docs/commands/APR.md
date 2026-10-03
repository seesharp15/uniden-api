# `APR` — Toggle analysis pause/resume

Pauses or resumes a running analysis mode.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | documented |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05 |
| Effect (worst form) | reversible |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  |  |
| SDS150 | ◐ documented |  |  |
| SDS200 | ◐ documented |  |  |
| BCD436HP | ◐ documented |  | X36 1.05 |
| BCD536HP | ◐ documented |  | X36 1.05 |

## Forms

### `APR,<analysis_mode>` (main)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `analysis_mode` | string | required |  |

Reply: `APR,OK`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Notes

- RC2 docs: There is no desired-state flag. Listed modes: SYSTEM_STATUS, RF_POWER_PLOT, CURRENT_ACTIVITY, LCN_MONITOR, ACTIVITY_LOG, RAW_DATA_OUTPUT. LCN_FINDER and BAND_SCOPE are omitted.
- pitfalls: No state parameter and no state query; one command serves both pause and resume, so it presumably toggles (inferred from the title 'Pauze/Resume')
- pitfalls: LCN_FINDER and BAND_SCOPE are not APR modes
- pitfalls: V0.01's detail page is lost
- interactions: `APR,1` stops the empty-mode AST stream
- interactions: From a paused analysis the project returns to scanning in 0.10 s

## Sources

- RC2 p.9
- RC2 p.34
- X36 p.3 (command list)
- WEB radioreference-forums/sds100-protocol-docs-373083-p2.html
- RESEARCH ../NEXT.md
