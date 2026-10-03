# `sdc` — silent; port may go deaf

Accepted with no reply; on 1.03.01 the interface stopped responding afterwards.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | measured |
| Effect (worst form) | hazardous |
| Hazard | silences-port |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply classes seen | `none` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◔ reported |  | answered on fw 1.03.01 (rbn's sieve, 2018) |

## Forms

### `sdc` (main)

Effect: **hazardous**

## Notes

- rbn: Lower case. NO RETURN DATA: the interface 'goes deaf' after this command.
- pitfalls: Treat as hostile; leave until last in any experiment
- open: Does the next command still answer on 1.23.15?
- The port goes deaf (reported on fw 1.03.01).

## Sources

- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RADIO 2026-10-01 fw 1.23.15 (sds100-observed.json#sdc)
- RESEARCH sources/rbn-sieve-fw10301.json
