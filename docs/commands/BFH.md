# `BFH` — Band Scope Frequency Hold (x36)

Holds the band scope on a frequency on the BCDx36HP; the SDS has no band scope.

| | |
|---|---|
| Protocol | remote |
| Status | preliminary (seed record, not yet reviewed) |
| Confidence | documented |
| Documented in | X36 1.05, PLAN017 0.17 |
| Effect (worst form) | read-only |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | · unknown |  | the SDS has no band scope; Not in the 1.23.15 walk results |
| BCD436HP | ◐ documented |  | X36 1.05 body only; missing from its index; In the V1.05 body (not its command list) and in plan v0.17 marked Delete |
| BCD536HP | ◐ documented |  | X36 1.05 body only; missing from its index |

## Forms

### `BFH` (main)

Effect: **read-only**

## History

- **RC Plan v0.17 (2015)**: Planned for the BCDx36HP and marked 'Delete' in the plan's index; absent from every published spec.

## Sources

- X36 p.3 (command list)
- WEB uniden-info/BCDx36HP_RemoteCommand_Specification_V1_05.pdf
- WEB p.3
