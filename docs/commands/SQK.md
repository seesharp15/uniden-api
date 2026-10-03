# `SQK` — Read/write system quick keys

Reads or sets the 100 system quick-key states under one favorites-list quick key.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | conflicting |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05 |
| Effect (worst form) | setting |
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

### `SQK,<favorites_qk>` (set)

Effect: **setting**

| Field | Shape | | Meaning |
|---|---|---|---|
| `favorites_qk` | string | required |  |

Reply: `SQK,<favorites_qk>,<system_qk>,<S0>,...,<S99>`

### `SQK,<favorites_qk>,<S0>,...,<S99>` (set2)

Effect: **setting**

| Field | Shape | | Meaning |
|---|---|---|---|
| `favorites_qk` | string | required |  |
| `S0` | string | required |  |
| `S99` | string | required |  |

Reply: `SQK,OK`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Errata

- The get reply is printed with an extra the request lacks, in all three versions; the SDS100 returned exactly 100 states with no scope prefix, contradicting the public errata's '101 or 102 fields'.

## Notes

- RC2 docs: Source unexpectedly includes system_qk in the read response. Parser accepts 101 or 102 fields and takes the final 100 states. Raw reply remains accessible with command().
- pitfalls: NG inside a menu

## Sources

- RC2 p.6
- X36 p.3 (command list)
- RADIO 2026-09-29 fw 1.23.15 (sds100-observed.json#SQK)
