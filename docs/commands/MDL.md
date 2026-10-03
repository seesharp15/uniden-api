# `MDL` — Model identification

Returns the model name and nothing else.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | measured |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05, PLAN017 0.17, BCD396T 7.13 |
| Effect (worst form) | read-only |
| Reply classes seen | `data`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | Answers MDL,SDS100 [RADIO 2026-10-01]; also validated on 1.26.01 by sdsctl [SDSCTL supported-models.md] |
| SDS150 | ◔ reported |  | Answers MDL,SDS150GBT on firmware 1.00.37 [WEB radiocli protocol.md] and in sdsctl's testing [SDSCTL supported-models.md]; documented as SDS150GBT [RC2 p.4] |
| SDS200 | ◔ reported |  | Documented value SDS200 [RC2 p.4]; sdsctl verifies the model with MDL on SDS200 1.26.01 [SDSCTL supported-models.md] |
| BCD436HP | ◐ documented |  | Value BCD436HP [X36 p.4] |
| BCD536HP | ◐ documented |  | Value BCD536HP [X36 p.4] |
| HP-1 | · unknown |  | No MDL in the HomePatrol-1 command set; its tab form RMT MODEL answers HomePatrol-1 (see the RMT record) |

## Forms

### `MDL` (get)

Effect: **read-only**

Reply: `MDL,<model>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `model` | enum {SDS100, SDS200, SDS150GBT, BCD536HP, BCD436HP} | required | Documented values [RC2 p.4] [X36 p.4]; match on the SDS150 prefix rather than the exact string, since one third-party table prints SDS150 [WEB radiocli protocol.md] |

## History

- **BCD396T 2004**: Same name and shape in the 2004 BC/BCD protocol; that radio answered MDL,BCD396T [BCD396T p.14].
- **X36 1.05**: Command no. 1 of the BCDx36HP spec; values BCD536HP and BCD436HP [X36 pp.3-4]. Present since the x36 line's first revision (inferred from the x36 history, which lists no addition for it [X36 p.2]).
- **RC001 0.01**: Carried into the SDS spec unchanged; values SDS100 and SDS200 already listed in the 2018 SDS100-only document [RC001 p.4].
- **RC2 2.00**: Adds the value SDS150GBT [RC2 p.4].

## Timing

- Round trip: median 3.4 ms
- Median over the 2026-10-01 timing run on SDS100 1.23.15 [RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md]

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-10-01 | SDS100 1.23.15 | `MDL` | `MDL,SDS100` | Console capture; lower-case mdl answered a bare ERR in the same session, so the name is case-sensitive. (RESEARCH sources/sds100-observed.json) |

## Errata

- SDS150 model string: SDS150GBT in V2.00 [RC2 p.4], in sdsctl's testing [SDSCTL supported-models.md] and in radiocli's command census; radiocli's membership table prints MDL,SDS150, probably shorthand (inferred) [WEB radiocli protocol.md].

## Notes

- Gives the model only; two radios of the same model are indistinguishable by MDL. Use ESN (undocumented) or the USB descriptor serial for identity [WEB radiocli protocol.md].
- sdsctl sends MDL on connect to verify the model and refuses to operate a mismatched radio; it normalises SDS150GBT to SDS150 while keeping the raw reply [SDSCTL supported-models.md].
- Still answers inside program mode on the SDS150 [WEB radiocli protocol.md].
- Read it first on connect to pick model-specific ranges such as VOL 0-15 versus 0-29 [RC2 p.12].

## Sources

- RC2 p.4
- RC200 p.4
- RC001 p.4
- X36 p.3 (command list)
- X36 p.4
- PLAN017 p.4
- BCD396T p.14
- RADIO 2026-10-01 fw 1.23.15
- RESEARCH sources/sds100-observed.json
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- SDSCTL 2026-10-03/sds200-0.30.0/sds200-0.30.0/docs/supported-models.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
