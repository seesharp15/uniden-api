# `EPG` — Exit Program Mode (absent on the SDS)

The family's program-mode exit; the SDS100 and SDS150 answer bare ERR to it in and out of program mode.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | measured |
| Documented in | BCD396T 7.13 |
| Effect (worst form) | read-only |
| Reply classes seen | `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | × absent | 1.23.15 | bare ERR to the one- and two-field forms in the 2026-09-28 walk |
| SDS150 | · unknown |  | Bare ERR from normal and program mode |
| BCD436HP | · unknown |  | Existed; fixed in firmware 1.10.02 |
| BCD536HP | · unknown |  | Existed; fixed in firmware 1.10.02 |

## Forms

### `EPG` (main)

Effect: **read-only**

Reply: `EPG,OK`

## Notes

- BCD396T: The scanner leaves Program Mode into Scan Hold Mode.
- BCD396T category: Programming Mode Control

## Sources

- BCD396T p.15
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#EPG)
- RESEARCH legacy/bcd396t.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
