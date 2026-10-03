# `DQK` — Read/write department quick keys

Reads or sets the 100 department quick-key states under one system quick key.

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

### `DQK,<favorites_qk>,<system_qk>` (set)

Effect: **setting**

| Field | Shape | | Meaning |
|---|---|---|---|
| `favorites_qk` | string | required |  |
| `system_qk` | string | required |  |

Reply: `DQK,<favorites_qk>,<system_qk>,<S0>,...,<S99>`

### `DQK,<favorites_qk>,<system_qk>,<S0>,...,<S99>` (set2)

Effect: **setting**

| Field | Shape | | Meaning |
|---|---|---|---|
| `favorites_qk` | string | required |  |
| `system_qk` | string | required |  |
| `S0` | string | required |  |
| `S99` | string | required |  |

Reply: `DQK,OK`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Notes

- RC2 docs: Same 100-state semantics as FQK. Scope identifiers are quick keys, not RAM indices.
- pitfalls: NG inside a menu
- pitfalls: Observed reply: exactly 100 states, no prefix

## Sources

- RC2 p.6
- RC2 p.7
- X36 p.3 (command list)
- RC2 p.6
- RADIO 2026-09-29 fw 1.23.15 (sds100-observed.json#SQK)
- MARKS SDS_100_200#dept_qk
