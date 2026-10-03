# `BFH` — Band Scope Frequency Hold (x36)

Holds the band scope on a frequency on the BCDx36HP; the SDS line has no band scope.

| | |
|---|---|
| Protocol | remote |
| Status | preliminary |
| Confidence | documented |
| Documented in | X36 1.05, PLAN017 0.17 |
| Effect (worst form) | reversible |
| Reply classes seen | `CMD,OK` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | · unknown |  | no band scope; not in the 1.23.15 walk results |
| BCD436HP | ◐ documented |  | in the V1.05 body though missing from its command index; in PLAN017 marked Delete |
| BCD536HP | ◐ documented |  | in the V1.05 body though missing from its command index; in PLAN017 marked Delete |

## Forms

### `BFH,<freq>` (main)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `freq` | freq-hz | required |  |

Reply: `BFH,OK`

- Holds the band scope on the given frequency (x36).

## Notes

- The SDS replaced the band scope with the waterfall (GWF/PWF), so BFH has no SDS counterpart.

## Sources

- X36 p.10 (V1.05 body)
- WEB uniden-info/BCDx36HP_RemoteCommand_Specification_V1_05.pdf
- PLAN017 p.11
