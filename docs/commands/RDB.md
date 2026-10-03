# `RDB` — leave debug mode 2 (undocumented)

Exits debug mode 2 (entered with `cdb,2`); answers bare ERR outside that mode.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | measured |
| Effect (worst form) | read-only |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | · unknown |  |  |

## Forms

### `RDB` (main)

Effect: **read-only**

## Notes

- pitfalls: Proof that a command can exist in one mode and answer bare ERR (not NG) everywhere else
- reported by the owner (2026-10-01): RDB (in debug mode 2): leaves debug mode 2
- reported by the owner: Upper case. Answered bare ERR in the walk, outside debug mode, so it only exists, or only answers, inside debug mode 2. Note it answered ERR, not NG.

## Sources

- RADIO 2026-10-01 fw 1.23.15 (sds100-observed.json#RDB)
- RESEARCH sources/owner-notes-2026-10-01.json
- WEB radioreference-forums/sds100-protocol-docs-373083-p2.html
