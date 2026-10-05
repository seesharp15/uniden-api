# `GCS` — Read charge status

Reports battery charge state, voltage, remaining capacity, current and temperature; refused by the SDS100, answered by the SDS150, and the reply ends in LF.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | conflicting |
| Documented in | RC2 2.00 |
| Effect (worst form) | read-only |
| Reply classes seen | `data`, `ERR`, `NG` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | × absent | 1.23.15 | Refused: 20 of 20 sends answered in the ERR/NG class, median 1.34 ms [RADIO 2026-09-28]; a generic ERR on 1.26.01 per sdsctl, which reads the optional GSI Property Battery instead [SDSCTL supported-models.md]; ERR on 1.26.01 (scanner-manager wiki) |
| SDS150 | ◔ reported |  | Answers on 1.00.37, including a state 8 and a sixth field the spec lacks [WEB radiocli protocol.md]; sdsctl implements it for the SDS150 but has not verified it on hardware [SDSCTL supported-models.md] |
| SDS200 | · unknown |  | No model restriction in the spec [RC2 p.12]; sdsctl's matrix says No and its battery operation refuses the SDS200 as a non-handheld, without a capture [SDSCTL supported-models.md] |
| BCD436HP | × absent |  | Not in the X36 1.05 command list [X36 p.3] |
| BCD536HP | × absent |  | Not in the X36 1.05 command list [X36 p.3] |

## Forms

### `GCS` (get)

Effect: **read-only**

Reply: `GCS,CST=<state>,VOLT=<mV>mV:<percent>%,CURR=<mA>mA,TEMP=<celsius>C`

| Field | Shape | | Meaning |
|---|---|---|---|
| `state` | enum {0, 1, 2, 3, 4, 5, 6} | required | CST: 0 no external power or no battery, 1 gauge IC (BQ27426) initialising, 2 abnormal temperature, 3 abnormal power, 4 full charge, 5 recharge, 6 charging [RC2 p.12]; an SDS150 also returned 8 [WEB radiocli protocol.md] |
| `mV` | int | required | Battery voltage in mV [RC2 p.12] |
| `percent` | int | required | Remaining capacity in % [RC2 p.12] |
| `mA` | int | required | Charge (+) or discharge (-) current in mA; signed [RC2 p.12] |
| `celsius` | decimal | required | Battery temperature in degrees C, space-padded in the example (TEMP=  27.65C) [RC2 p.12] |
| `extra` | string | optional | A sixth, undocumented trailing field (1202) seen once on an SDS150 [WEB radiocli protocol.md] |

Reply: `ERR`

- The reply is printed ending in \n, the only command in the spec that does [RC2 p.12]; a reader waiting for CR hangs [WEB radiocli protocol.md].
- Parse by splitting on commas, then on = and :, stripping the unit suffixes; accept states above 6 and extra fields.

## History

- **RC2 1.03**: Added with POF on 2024-12-04 (history line Append POF/GCS command); that document is not in hand [RC2 p.2].
- **RC2 2.00**: Printed as command no. 32 with the CST table, the five fields and an example [RC2 pp.3, 12]. Absent from V0.01, V1.02 and the x36 list [RC001 p.3] [RC200 p.3] [X36 p.3].

## Timing

- Round trip: median 1.34 ms
- Median of the SDS100's refusal over 20 sends on 1.23.15 [RADIO 2026-09-28]; no timing for an answering radio.

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `GCS (20 sends)` | `ERR/NG class every time, median 1.34 ms` | From session transcripts, re-check. Charge status is refused on the SDS100; the exact reply text was not saved. (RESEARCH sources/sds100-observed.json) |

## Errata

- The spec states no model restriction [RC2 p.12], but the SDS100 refuses GCS on 1.23.15 and 1.26.01 [RADIO 2026-09-28] [SDSCTL supported-models.md]. It arrived with POF in 1.03, names a gauge chip, and GST's charge-LED field is SDS150-only, so it targets the SDS150 (inferred) [RC2 pp.2, 11-12].
- An SDS150 returned CST=8 and a sixth trailing field, both outside the spec [WEB radiocli protocol.md]; treat the state table as incomplete and never assume the field count.
- The reply ends in LF where every other reply ends in CR [RC2 p.12].

## Notes

- On the SDS100 use the optional Battery attribute of the GSI/PSI Property element (0.0-3.3, unit unstated) instead; it can also be absent [RC2 p.19] [SDSCTL supported-models.md].
- Whether an SDS200 on external power answers GCS is untested; its CST 0 (no external power or no battery) would be the expected value if it did.
- Other clients: sdsctl routes its battery operation to GCS on the SDS150 only, to GSI Battery on the SDS100, and refuses it on the SDS200 [SDSCTL supported-models.md].
- The scanner-manager wiki: GCS answers ERR on the SDS100 (MAIN 1.26.01), though V2.00 lists it; may be SDS200/SDS150 only.

## Sources

- RC2 p.2
- RC2 p.3
- RC2 p.11 (LED2 SDS150 only)
- RC2 p.12
- RC2 p.19 (Property Battery)
- RC200 p.3 (command list, GCS absent)
- RC001 p.3 (command list, GCS absent)
- X36 p.3 (command list, GCS absent)
- RADIO 2026-09-28 fw 1.23.15
- RESEARCH sources/sds100-observed.json
- SDSCTL 2026-10-03/sds200-0.30.0/sds200-0.30.0/docs/supported-models.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB github/disturbedkh_scanner-manager_wiki/RE-Serial-Protocol.md (scanner-manager wiki (fetched 2026-10-04; SDS100 MAIN 1.26.01, SUB 1.03.15))
