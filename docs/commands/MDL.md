# `MDL` — Model identification

Returns the model name.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | conflicting |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05, BCD396T 7.13 |
| Effect (worst form) | read-only |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  | `MDL,SDS100` (observed 2026-10-01) |
| SDS150 | ◐ documented |  | `SDS150GBT` added in V2.00; observed `MDL,SDS150GBT` |
| SDS200 | ◐ documented |  | `SDS200`; already listed in the 2018 SDS100-only V0.01 |
| BCD436HP | ◐ documented |  | X36 1.05; BCD536HP / BCD436HP |
| BCD536HP | ◐ documented |  | X36 1.05 |
| HP-1 | · unknown |  | tab form `RMT⇥MODEL` → `HomePatrol-1` (serial.rmt-model) |

## Forms

### `MDL` (main)

Effect: **read-only**

Reply: `MDL,<model>`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Errata

- SDS150 model string: `SDS150GBT` in V2.00 and sdsctl; radiocli's census shows `MDL,SDS150GBT` but its membership table shows `MDL,SDS150`

## Notes

- RC2 docs: Documented model strings: SDS100, SDS200, SDS150GBT.
- pitfalls: Gives the model only; two radios of the same model are indistinguishable; use ESN for identity
- interactions: Lower-case `mdl` → ERR
- interactions: Median round trip 3.4 ms
- firmware: all spec versions
- BCD396T category: System information

## Sources

- RC2 p.4
- X36 p.3 (command list)
- BCD396T p.14
- RC200 p.4
- RC001 p.4
- RADIO 2026-10-01 fw 1.23.15 (sds100-observed.json#VER)
- WEB github/readmes/stevenboyd78_sdsctl_docs_supported-models.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
