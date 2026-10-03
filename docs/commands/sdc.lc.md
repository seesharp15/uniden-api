# `sdc` — Silent; the port may go deaf (lower case)

Accepted with no reply; on firmware 1.03.01 the interface stopped responding afterwards.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | measured |
| Effect (worst form) | hazardous |
| Hazard | silences-port |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply | none expected |
| Reply classes seen | `none` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | owner, 2026-10-01: no reply and no visible change; rbn (1.03.01) reported the interface 'goes deaf' afterwards |

## Forms

### `sdc` (main)

Effect: **hazardous**

Reply: `(no reply)`

- No reply and no visible change on the owner's radio; whether the next command still answers on 1.23.15 was not checked.

## Notes

- Treat as hostile; leave it until last in any experiment.

## Sources

- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RADIO 2026-10-01 fw 1.23.15 (sds100-observed.json#sdc)
- RESEARCH sources/rbn-sieve-fw10301.json
