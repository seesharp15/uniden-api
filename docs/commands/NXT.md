# `NXT` — Move forward from a target

Steps forward through systems, departments, sites, channels, search frequencies and other targets.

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

### `NXT,<target>,<option1>,<option2>,<count>` (main)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `target` | enum {} | required | seed: fill the value set |
| `option1` | string | required |  |
| `option2` | string | required |  |
| `count` | int | required |  |

Reply: `NXT,OK`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Notes

- RC2 docs: Count 1-8. Target and options are command-specific; see targets.md.
- pitfalls: In Repeater Find, NXT/PRV/HLD cancel Repeater Find and return to Custom Search, Quick Search or Close Call
- pitfalls: Not valid for FL, SFREQ, ATGID, AFREQ, CS_BANK, UREC_FOLDER; BAND_SCOPE is struck through

## Sources

- RC2 p.5
- RC2 p.6
- RC2 p.14
- X36 p.3 (command list)
- RC2 p.5
