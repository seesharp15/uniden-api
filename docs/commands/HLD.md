# `HLD` — Hold a selected object

Holds on a system, department, site, channel, TGID, search frequency, weather or tone-out channel, CC hit or recording file.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | measured |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05 |
| Effect (worst form) | reversible |
| Reply classes seen | `ERR`, `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 |  |
| SDS150 | ◐ documented |  |  |
| SDS200 | ◐ documented |  |  |
| BCD436HP | ◐ documented |  | X36 1.05 |
| BCD536HP | ◐ documented |  | X36 1.05 |

## Forms

### `HLD,<target>,<option1>,<option2>` (main)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `target` | enum {} | required | seed: fill the value set |
| `option1` | string | required |  |
| `option2` | string | required |  |

Reply: `HLD,OK`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-10-01 | SDS100 1.23.15 | `HLD,CFREQ,107` | `ERR` | HLD needs both option fields, even when the second is empty. Missing it gives a bare ERR (wrong field count). (RESEARCH sources/sds100-observed.json) |
| 2026-10-01 | SDS100 1.23.15 | `HLD,CFREQ,107,` | `HLD,OK; GSI: Scan Hold on the channel, Hold="On"` | HLD needs both option fields, even when the second is empty. Missing it gives a bare ERR (wrong field count). (RESEARCH sources/sds100-observed.json) |

## Notes

- RC2 docs: No release boolean is defined. Favorites and site frequencies cannot be held. Target table includes sites and several search/replay targets.
- pitfalls: There is no release form in any spec version
- pitfalls: Both option fields must be present, even when the second is empty
- pitfalls: Detect a hold from element `Hold` attributes or a Mode ending in 'Hold', not from a fixed Mode list
- pitfalls: Holds survive a clean reboot but not a crash reboot
- interactions: Observed: `HLD,CFREQ,107` → `ERR`; `HLD,CFREQ,107,` → `HLD,OK` and GSI showed Scan Hold with `Hold="On"`
- interactions: A system hold keeps `Mode="Scan Mode"` with Hold=On on the element; a channel hold becomes `Scan Hold` (conventional) or `Trunk Scan Hold` (trunked, not in the p.19 list)
- interactions: Engage 0.25 s; system release 2.06 s
- interactions: SDS150: `JPM,SCN_MODE,0xFFFFFFFF` (start scanning from the top) is what releases a hold
- open: Repeating HLD on a held object: toggle or no-op?

## Sources

- RC2 p.7
- RC2 p.14
- X36 p.3 (command list)
- RC2 p.7
- RADIO 2026-10-01 fw 1.23.15 (sds100-observed.json#HLD)
- RESEARCH ../NEXT.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
