# `rbt` — rbt (lower case): a status read, not a reboot

Lower-case command. Bare rbt answers rbt,0 on the SDS100 (1.23.15), inside program mode and out, and does nothing visible; with any comma argument it answers a bare ERR. Despite the name it did not reboot the radio. What the value means is not established.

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
| `n` | int | required | 0 when measured; meaning unknown |

Reply: `ERR`

- rbt<TAB>0 also answers rbt,0: the radio ignored what followed the tab.
- RMT<TAB>rbt answers RMT<TAB>ERR<TAB>494 in program mode.

## Notes

- Lower case; purpose inferred from the name. Kept on the deny list as a precaution; untried on either firmware here.

## Sources

- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH sources/rbn-sieve-fw10301.json
- RADIO 2026-10-04 fw 1.23.15 (owner's SDS100, program-mode session through RadioFreq's console)
