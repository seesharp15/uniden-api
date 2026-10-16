# `SQL` — Read/write squelch

Reads or sets the squelch level; 0-15 on the SDS100 and SDS150, 0-19 on the SDS200.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | conflicting |
| Documented in | RC2 2.00, BCD396T 7.13 |
| Effect (worst form) | setting |
| Reply classes seen | `data`, `CMD,OK`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | Range 0-15 [RC2 p.13]; answered every health check including in program mode, median 2.1 ms, reply text not saved [RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md] [RADIO 2026-09-28]; validated by sdsctl on 1.26.01 [SDSCTL supported-models.md] |
| SDS150 | ◔ reported |  | Range 0-15 [RC2 p.13]; set acknowledged with the bare name on 1.00.37 [WEB radiocli protocol.md] |
| SDS200 | ◔ reported |  | Range 0-19 [RC2 p.13]; on 1.26.01 over UDP, squelch set 2 to 3 to 2 with SQL,OK each time and confirmed by reads [SDSCTL supported-models.md] |
| BCD436HP | ● measured | 1.28.15 | Works on 1.28.15, range 0-15 as on the SDS100 (the owner, 2026-10-06); VOL,3 then VOL read back 3 |
| BCD536HP | ◔ reported |  | Not in X36 1.05 [X36 p.3] [RH536 Form1.cs] |

## Forms

### `SQL` (get)

Effect: **read-only**

Reply: `SQL,<level>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `level` | int SDS100 0–15, SDS150 0–15, SDS200 0–19 | required |  |

### `SQL,<level>` (set)

Effect: **setting**

| Field | Shape | | Meaning |
|---|---|---|---|
| `level` | int SDS100 0–15, SDS150 0–15, SDS200 0–19 | required | [RC2 p.13]. Which end is open or closed is not stated; the BCD396T's 0 was open and 15 closed [BCD396T p.35] |

Reply: `SQL,OK`

Reply: `SQL`

- Assume the SDS100 checks only the field count, as it does for VOL, and validate in the client (inferred) [RADIO 2026-09-29].
- Accept either acknowledgement and re-read SQL afterwards.

## History

- **BCD396T 2004**: Same get and set forms; 0 open, 1-14, 15 closed; the set answered SQL,OK [BCD396T p.35].
- **X36 1.05**: Not in the BCDx36HP command list [X36 p.3], yet Uniden's RH-536HP client polls SQL [RH536 Form1.cs].
- **RC001 0.01**: Not listed [RC001 p.3], although Property SQL already gave 0-19 or 0-15 [RC001 p.20]; SDS100 1.03.01 answered SQL in rbn's 2018 sieve [RESEARCH sources/rbn-sieve-fw10301.json].
- **RC2 2.00**: First documented, shaded, no revision-history line, and the level field mislabelled Volume Level [RC2 pp.2, 13]; absent from V1.02 [RC200 p.3].

## Timing

- Round trip: median 2.1 ms
- Median on SDS100 1.23.15 [RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md].

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `SQL in program mode (after PRG)` | `answered unchanged` | Walk health check; the reply text was not saved. SQL, VOL, DTM, URC and GLT,FL kept working while SVC and LCR answered ERR and FQK answered NG. (RESEARCH sources/sds100-observed.json) |

## Reported

Seen by someone else on their hardware, or in notes this project does not treat as a source of truth; not repeated here yet.

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-10-03 | SDS100 1.23.15 | `KEY,F,P then KEY,^,P, then knob turns` | `The screen's bottom rows show SQUELCH LEVEL with the level, the battery voltage and a 15-cell bar; Func goes out at once` | The knob route to the same setting, drawn like the volume bar. Date is the commit date of RadioFreq's note; the observation was made on the owner's SDS100 (1.23.15) while building its demo radio. From RadioFreq's notes on the same radio; not a source of truth, so reported until repeated here. (RF docs/live/sds100-behavior.md) |

## Errata

- V2.00 labels the SQL level field Volume Level, a copy slip; the command and heading say squelch [RC2 p.13].
- SQL appears in V2.00 shaded as new with no revision-history line, and is absent from V0.01, V1.02 and the x36 list [RC2 pp.2, 13] [RC001 p.3] [RC200 p.3] [X36 p.3]; the firmware had it in 2018 [RESEARCH sources/rbn-sieve-fw10301.json].
- Set acknowledgement: bare SQL in the spec and on the SDS150 [RC2 p.13] [WEB radiocli protocol.md], SQL,OK on the SDS200 1.26.01 over UDP [SDSCTL supported-models.md]; the SDS100's SQL acknowledgement has not been captured.
- The spec does not say which end of the range is open or closed [RC2 p.13].

## Notes

- Also reported by the GSI/PSI Property SQL attribute [RC001 p.20] and stored as profile.cfg GlobalSetting Squelch [FS2 p.20].
- Keeps working in program mode [RADIO 2026-09-28]. Whether it is refused inside a menu, as SVC is, is unknown.
- Other clients: Uniden's RH-536HP polls SQL alongside STS and VOL [RH536 Form1.cs]; sdsctl sends the typed SQL, accepts SQL,OK and confirms with the getter [SDSCTL daemon-api.md].

## Sources

- RC2 p.2
- RC2 p.13
- RC001 p.20 (Property SQL 0-19 or 0-15)
- RC200 p.3 (command list, SQL absent)
- X36 p.3 (command list, SQL absent)
- BCD396T p.35
- RADIO 2026-09-28 fw 1.23.15
- RESEARCH sources/sds100-observed.json
- RESEARCH sources/rbn-sieve-fw10301.json
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- RF docs/live/sds100-behavior.md
- RH536 Form1.cs
- SDSCTL 2026-10-03/sds200-0.30.0/sds200-0.30.0/docs/supported-models.md
- SDSCTL 2026-10-03/sds200-0.30.0/sds200-0.30.0/docs/daemon-api.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- FS2 p.20 (profile.cfg GlobalSetting Squelch)
