# `AVD` — Set avoid state

Avoids permanently or temporarily, or stops avoiding, a system, department, site, channel, CC hit, search frequency, ID-search TGID or discovery hit.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | documented |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05 |
| Effect (worst form) | setting |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  |  |
| SDS150 | ◐ documented |  |  |
| SDS200 | ◐ documented |  |  |
| BCD436HP | ◐ documented |  | X36 1.05 |
| BCD536HP | ◐ documented |  | X36 1.05 |

## Forms

### `AVD,<target>,<option1>,<option2>,<status>` (main)

Effect: **setting**

| Field | Shape | | Meaning |
|---|---|---|---|
| `target` | enum {} | required | seed: fill the value set |
| `option1` | string | required |  |
| `option2` | string | required |  |
| `status` | enum {} | required | seed: fill the value set |

Reply: `AVD,OK`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Notes

- RC2 docs: 1 permanent, 2 temporary, 3 stop avoiding. The missing comma before status on p.7 is corrected using the p.14 example. Query state with GSI/GLT.
- pitfalls: The request line is printed without a comma before STATUS in all three versions; the p.14 example has it
- pitfalls: Search-mode frequencies are avoided only through AFREQ: `AVD,QS_FREQ,…` is a bad command
- pitfalls: Cannot avoid a favorites list, a site frequency, a repeater-find frequency, recordings, or the virtual 'Unknown' ID-search department

## Sources

- RC2 p.7
- RC2 p.14
- X36 p.3 (command list)
- RC2 p.7
- MARKS SDS_100_200#scan_avoid
