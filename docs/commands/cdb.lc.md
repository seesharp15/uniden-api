# `cdb` — HomePatrol checksum check on/off

Turns the checksum check for the tab-separated HomePatrol commands (AUF, RMT) on or off.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | measured |
| Effect (worst form) | hazardous |
| Hazard | power-cycle-to-exit |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◔ reported |  | answered on fw 1.03.01 (rbn's sieve, 2018) |

## Forms

### `cdb` (main)

Effect: **hazardous**

## Notes

- rbn: lower case
- interactions: The checksum is the decimal byte sum described in serial.hp-tab-protocol
- open: Exact replies not captured; does `cdb,M,0` let `RMT⇥MODEL` work without a checksum field?
- reported by the owner (2026-10-01): cdb,M,1: enables the checksum check for HP commands (AUF, RMT)
- reported by the owner (2026-10-01): cdb,M,0: disables it
- reported by the owner (2026-10-01): cdb,1: debug mode 1; power down to exit
- reported by the owner (2026-10-01): cdb,2: debug mode 2; RDB to exit
- reported by the owner: Lower case. The walk's upper-case CDB answered bare ERR to both forms, so case matters to the parser and the walk could not have found this.
- Debug mode 1 needs a power-down to exit; mode 2 exits with RDB.

## Sources

- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH sources/owner-notes-2026-10-01.json
- WEB radioreference-forums/sds100-protocol-docs-373083-p2.html
- RESEARCH undocumented-commands.md
