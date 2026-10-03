# `GW2` — Read binary FFT values

The binary twin of GWF: 240 FFT values with no separators.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | conflicting |
| Documented in | RC2 2.00 |
| Effect (worst form) | read-only |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  |  |
| SDS150 | ◐ documented |  | Exists (cannot be found by a letters-only sweep) |
| SDS200 | ◐ documented |  | `GW2,1,ON` → `ERR` (fw 1.26.01, 2026-08-31) |
| BCD436HP | · unknown |  | not in X36 1.05 (2017); later x36 firmware untested |
| BCD536HP | · unknown |  | not in X36 1.05 (2017); later x36 firmware untested |

## Forms

### `GW2,<firmware-specific parameters>` (main)

Effect: **read-only**

| Field | Shape | | Meaning |
|---|---|---|---|
| `firmware-specific_parameters` | string | required |  |

Reply: `<configured reply prefix>,<binary payload>`

## History

- **SDS spec V2.00**: Introduced (first documented in RC2).

## Errata

- Documented in V2.00; refused on SDS200 1.26.01.

## Notes

- RC2 docs: Heading/history say GW2, but r… (201 characters; display dump reduced to its shape)
- pitfalls: The body under the GW2 heading says GWF (copy-paste)
- pitfalls: Byte width per bin is not stated (inferred 240 raw bytes)
- firmware: Spec V2.00 (2025-07-07)

## Sources

- RC2 p.11
- RC2 p.12
- RC2 p.2
- WEB github/readmes/stevenboyd78_sdsctl_docs_advanced-protocol-research.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
