# `RDB` — Leave debug mode 2

Exits debug mode 2, which cdb,2 enters; it answers bare ERR outside that mode.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | measured |
| Effect (worst form) | reversible |
| Reply classes seen | `data`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | owner: cdb,2 enters debug mode 2, RDB exits it; bare ERR in the walk, outside debug mode |

## Forms

### `RDB` (main)

Effect: **reversible**

Reply: `(leaves debug mode 2)`

Reply: `ERR`

- Answers bare ERR, not NG, outside debug mode 2, so a mode-only command can look like a non-command.

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-10-01 | SDS100 1.23.15 | `RDB (in debug mode 2)` | `leaves debug mode 2` | Confirms RDB is the exit for the debug mode cdb,2 enters. (RESEARCH sources/sds100-observed.json) |

## Notes

- Proof that bare ERR across the walk does not rule a command out.

## Sources

- RADIO 2026-10-01 fw 1.23.15 (sds100-observed.json#RDB)
- RESEARCH sources/owner-notes-2026-10-01.json
- WEB radioreference-forums/sds100-protocol-docs-373083-p2.html
