# `cdb` — HomePatrol checksum switch and debug modes (lower case)

Lower-case cdb either toggles the checksum check for the tab HomePatrol commands (cdb,M,0/1) or enters a debug mode (cdb,1 power down to exit, cdb,2 RDB to exit).

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | measured |
| Effect (worst form) | hazardous |
| Hazard | power-cycle-to-exit |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | owner, 2026-10-01; the upper-case CDB answered bare ERR in the walk, so case matters |

## Forms

### `cdb,M,<0|1>` (checksum)

Effect: **setting**

| Field | Shape | | Meaning |
|---|---|---|---|
| `flag` | enum {0, 1} | required | 1 enables, 0 disables the checksum check for AUF and RMT |

Reply: `(reply not captured)`

- cdb,M,0 is the way to send HomePatrol (RMT, AUF) frames without a checksum field.

### `cdb,1` (debug1)

Effect: **hazardous**

Reply: `(enters debug mode 1)`

- Debug mode 1; only a power-down exits.

### `cdb,2` (debug2)

Effect: **hazardous**

Reply: `(enters debug mode 2)`

- Debug mode 2; RDB exits it. A debug stream of PLL retunes, dibits and SP/SC events was captured in one of these modes.

## Notes

- The checksum is the decimal byte sum used by the HomePatrol tab layer (RMT, AUF).
- Exact replies for the cdb,M forms were not captured.

## Sources

- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH sources/owner-notes-2026-10-01.json
- WEB radioreference-forums/sds100-protocol-docs-373083-p2.html
- RESEARCH undocumented-commands.md
