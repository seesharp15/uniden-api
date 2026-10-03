# `PRV` — Move backward from a target

Steps backward; the mirror of NXT.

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

### `PRV,<target>,<option1>,<option2>,<count>` (main)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `target` | enum {} | required | seed: fill the value set |
| `option1` | string | required |  |
| `option2` | string | required |  |
| `count` | int | required |  |

Reply: `PRV,OK`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Notes

- RC2 docs: Count 1-8. Preserve unused positional fields as empty strings.
- pitfalls: Same target limits and Repeater Find rule as NXT

## Sources

- RC2 p.6
- RC2 p.14
- X36 p.3 (command list)
- RC2 p.5
