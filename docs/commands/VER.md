# `VER` — Firmware identification

Returns the main-CPU firmware version as the text Version x.xx.xx.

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
| SDS100 | ● measured | 1.23.15 | VER,Version 1.23.15 on the owner's radio [RADIO 2026-10-01]; sdsctl validated firmware readout on 1.26.01 [SDSCTL supported-models.md] |
| SDS150 | ◔ reported |  | Version 1.00.37 on radiocli's radio [WEB radiocli protocol.md] |
| SDS200 | ◐ documented |  | [RC2 p.4]; no capture in the sources |
| BCD436HP | ◐ documented |  | [X36 p.4] |
| BCD536HP | ◐ documented |  | [X36 p.4] |
| HP-1 | · unknown |  | No VER; the tab form RMT VERSION returns firmware, database and help-file versions (see the RMT record) |

## Forms

### `VER` (get)

Effect: **read-only**

Reply: `VER,<version>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `version` | string | required | The whole text, including the word Version and a space: Version x.xx.xx [RC2 p.4]. Keep it verbatim. |

## History

- **BCD396T 2004**: Same name in the 2004 protocol, answering VER,VR1.00 [BCD396T p.14].
- **X36 1.05**: Command no. 2 of the BCDx36HP spec with the Version x.xx.xx text [X36 pp.3-4]; no x36 history line mentions it, so present since 1.00 (inferred) [X36 p.2].
- **RC001 0.01**: Carried into the SDS spec unchanged [RC001 p.4]; identical in V1.02 and V2.00 [RC200 p.4] [RC2 p.4].

## Timing

- Round trip: median 2 ms
- Median on SDS100 1.23.15 [RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md]

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-10-01 | SDS100 1.23.15 | `VER` | `VER,Version 1.23.15` | Console capture. Lower-case ver answered ERR in the same session. (RESEARCH sources/sds100-observed.json) |
| 2026-09-28 | SDS100 1.23.15 | `(front panel Firmware Version screen)` | `Main 1.23.15, Sub 1.03.06` | VER carries only the Main value; the sub-CPU version is shown on the front panel and on the TST,1 test screen, never over VER. (RESEARCH sources/sds100-observed.json) |

## Notes

- Reports the main CPU only. The SDS100's sub-CPU firmware (1.03.06 on the owner's radio) is visible on the front panel and the TST,1 screen [RADIO 2026-09-28] [RADIO 2026-10-01].
- Log the VER text with every capture, and gate firmware-dependent behaviour on it.
- Still answers inside program mode on the SDS150 [WEB radiocli protocol.md].

## Sources

- RC2 p.4
- RC200 p.4
- RC001 p.4
- X36 p.3 (command list)
- X36 p.4
- PLAN017 p.4
- BCD396T p.14
- RADIO 2026-10-01 fw 1.23.15
- RADIO 2026-09-28 fw 1.23.15
- RESEARCH sources/sds100-observed.json
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- SDSCTL 2026-10-03/sds200-0.30.0/sds200-0.30.0/docs/supported-models.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
