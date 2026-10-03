# `rbt` — Possibly reboot (lower case); untried

Lower-case command reported active on firmware 1.03.01; the name suggests a reboot, but it has not been tried.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | reported |
| Effect (worst form) | hazardous |
| Hazard | reboots |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◔ reported |  | active on 1.03.01 (rbn's 2018 sieve); not retried on 1.23.15 |

## Forms

### `rbt` (main)

Effect: **hazardous**

Reply: `(active; reply not recorded)`

- The name reads as reboot; treated as a reboot by default until shown otherwise.

## Notes

- Lower case; purpose inferred from the name. Kept on the deny list as a precaution; untried on either firmware here.

## Sources

- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH sources/rbn-sieve-fw10301.json
