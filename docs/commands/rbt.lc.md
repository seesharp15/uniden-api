# `rbt` — rbt (lower case): probably a reboot counter

Lower-case command. Bare rbt answers rbt,<n> and does nothing visible; any comma argument gets a bare ERR. It does not reboot the radio. On the SDS100 (1.23.15) it answered rbt,0 after a power cycle and rbt,5 later the same evening, after several self-reboots through MSM,<seconds>: most likely the count of software reboots since power-on (inferred; not yet confirmed one reboot at a time).

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | measured |
| Effect (worst form) | read-only |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◔ reported |  | active on 1.03.01 (rbn's 2018 sieve); not retried on 1.23.15 |

## Forms

### `rbt` (get)

Effect: **read-only**

Reply: `rbt,<n>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `n` | int | required | 0 after a power cycle, 5 after several MSM reboots: probably software reboots since power-on (inferred) |

Reply: `ERR`

- rbt<TAB>0 also answers rbt,0: the radio ignored what followed the tab.
- RMT<TAB>rbt answers RMT<TAB>ERR<TAB>494 in program mode.
- To confirm: read rbt, send MSM,1, reconnect, read rbt again (one more?); then power cycle and read it (0?).

## Notes

- Lower case; purpose inferred from the name. Kept on the deny list as a precaution; untried on either firmware here.

## Sources

- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH sources/rbn-sieve-fw10301.json
- RADIO 2026-10-04 fw 1.23.15 (owner's SDS100, program-mode session through RadioFreq's console)
