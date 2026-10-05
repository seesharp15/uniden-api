# `rbt` — rbt (lower case): reboot counter

Lower-case command. Bare rbt answers rbt,<n>, the number of software reboots: on the SDS100 (1.23.15) it read 5, then 6 after one more MSM,2 self-reboot (measured 2026-10-04), and 0 after a power cycle earlier that evening (so probably counted since power-on). Any comma argument gets a bare ERR. It does not itself reboot the radio.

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
| `n` | int | required | software reboots: one more per MSM,<seconds> self-reboot (5 then 6, measured); 0 after a power cycle (seen once) |

Reply: `ERR`

- rbt<TAB>0 also answers rbt,0: the radio ignored what followed the tab.
- RMT<TAB>rbt answers RMT<TAB>ERR<TAB>494 in program mode.
- Still to confirm: that a power cycle resets it to 0 (it read 0 after one, before the MSM reboots).

## Notes

- Lower case; purpose inferred from the name. Kept on the deny list as a precaution; untried on either firmware here.

## Sources

- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH sources/rbn-sieve-fw10301.json
- RADIO 2026-10-04 fw 1.23.15 (owner's SDS100, program-mode session through RadioFreq's console)
- RADIO 2026-10-04 fw 1.23.15 (owner's SDS100: rbt 5, MSM,2, rbt 6)
