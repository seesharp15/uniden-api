# `PRV` — Move backward from a target

Steps backward one to eight places through the same targets NXT steps forward through.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | documented |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05, PLAN017 0.17 |
| Effect (worst form) | reversible |
| Reply classes seen | `CMD,OK`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  | [RC2 p.6]. Firmware 1.03.01 answered all 27 V0.01 commands [RESEARCH sources/rbn-sieve-fw10301.json]; no PRV exchange captured on 1.23.15 |
| SDS150 | ◔ reported |  | Listed as a known command by radiocli on 1.00.37 [WEB radiocli protocol.md] |
| SDS200 | ◔ reported |  | Exposed by sdsctl as a typed operation, replay-tested, hardware smoke test pending [SDSCTL supported-models.md] |
| BCD436HP | ◐ documented |  | [X36 p.5]; the RH-536HP client sends it for upward mouse-wheel scrolling [RH536 Form2.cs] |
| BCD536HP | ◐ documented |  | [X36 p.5] [RH536 Form2.cs] |

## Forms

### `PRV,<target>,<option1>,<option2>,<count>` (step)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `target` | enum → enums.navTargets | required | Same target set as NXT [RC2 p.14] |
| `option1` | string | required | xxx1 as for NXT: Index, TGID, frequency in 100 Hz units, or empty for CC [RC2 p.14] |
| `option2` | string | required | xxx2 as for NXT: parent Index where the sheet asks for one, otherwise empty; keep the comma [RC2 p.14] [RADIO 2026-10-01] |
| `count` | int 1–8 | required | COUNT [RC2 p.6] [X36 p.5] |

Reply: `PRV,OK`

- Same invalid targets and the same Repeater Find rule as NXT [RC2 p.14].

## History

- **X36 1.05**: Command no. 8 of the BCDx36HP spec, the mirror of NXT [X36 pp.3, 5, 14]; present since 1.00 (inferred from the x36 history) [X36 p.2].
- **RC001 0.01**: Carried into the SDS spec unchanged, BAND_SCOPE struck [RC001 pp.5-6, 13]; identical in V1.02 and V2.00 [RC200 p.5] [RC2 p.6].

## Timing

- Not measured on the owner's radio; see NXT.

## Errata

- Shares NXT's errata: the blank IREC_FILE cell, the 1-8 count against the RH-536HP client's clamp of 16, and the bare \r in the printed reply [RC2 pp.6, 14] [RH536 Form2.cs].

## Notes

- Other clients: Uniden's RH-536HP sends PRV for an upward mouse wheel and NXT for a downward one, with the same field builder [RH536 Form2.cs].
- Confirm the move with GSI; PRV,OK proves only the field count on the SDS100 [RADIO 2026-09-29].

## Sources

- RC2 p.6
- RC2 p.14
- RC200 p.5
- RC200 p.13
- RC001 p.5
- RC001 p.6
- RC001 p.13
- X36 p.3 (command list)
- X36 p.5
- X36 p.14
- PLAN017 p.5
- RH536 Form2.cs
- RH536 RemoteCommand.cs
- SDSCTL 2026-10-03/sds200-0.30.0/sds200-0.30.0/docs/supported-models.md
- RESEARCH sources/rbn-sieve-fw10301.json
- RESEARCH sources/sds100-observed.json
- WEB github/readmes/albeebe_radiocli_research_protocol.md
