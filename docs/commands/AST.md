# `AST` — Start analysis

Starts one of eight analysis modes; most then push XML or text records until paused or left.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | documented |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05 |
| Effect (worst form) | reversible |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 |  |
| SDS150 | ◐ documented |  |  |
| SDS200 | ◐ documented |  |  |
| BCD436HP | ◐ documented |  | X36 1.05 |
| BCD536HP | ◐ documented |  | X36 1.05 |

## Forms

### `AST,<mode>,<mode-specific parameters>` (main)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `mode` | enum {} | required | seed: fill the value set |
| `mode-specific_parameters` | string | required |  |

Reply: `AST,OK or XML/event/binary stream`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Notes

- RC2 docs: See analysis.md for every mode, parameter and response. Enter scan mode to load database before site analysis. Several inherited modes are explicitly removed in SDS100.
- pitfalls: No documented stop form; APR pauses; leaving the mode (e.g. JPM to scan) ends it
- pitfalls: The project's LCN_FINDER attempt was refused with `AST,ERR` (conditions unknown)
- interactions: Community (fw 1.02.03): AST takes two arguments; valid modes CURRENT_ACTIVITY, LCN_MONITOR, ACTIVITY_LOG, LCN_FINDER, SYSTEM_STATUS
- interactions: On an analysis screen GSI stops naming list, system, department and site
- interactions: Analyze is hidden from MSI and has no MNU entry point
- firmware: Band Scope, Raw Data Output and RF Power Plot carry a 'Removed in SDS100' overlay in every version that reaches them

## Sources

- RC2 p.9
- RC2 p.28
- RC2 p.29
- RC2 p.30
- RC2 p.31
- RC2 p.32
- RC2 p.33
- RC2 p.34
- X36 p.3 (command list)
- RC2 p.9
- WEB radioreference-forums/sds100-protocol-docs-373083-p2.html
- RESEARCH ../NEXT.md
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- MAN p.53
