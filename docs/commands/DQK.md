# `DQK` — Department quick keys

Reads or sets the 100 department quick-key states (0-99) under one system quick key of one favorites-list quick key.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | measured |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05 |
| Effect (worst form) | setting |
| Reply classes seen | `data`, `CMD,OK`, `NG` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | Outside a menu the reply carried exactly 100 states and no scope prefix; NG inside a menu. |
| SDS150 | ◐ documented |  | RC2 pp.6-7; radiocli lists the read form only. |
| SDS200 | ◐ documented |  | RC200 p.6. |
| BCD436HP | ◐ documented |  | X36 p.6; Uniden's RH-536HP client reads and writes it (RH536 RemoteCommand.cs). |
| BCD536HP | ◐ documented |  | X36 p.6. |

## Forms

### `DQK,<favorites_qk>,<system_qk>` (get)

Effect: **read-only**. Requires: not-in-menu

| Field | Shape | | Meaning |
|---|---|---|---|
| `favorites_qk` | int 0–99 | required |  |
| `system_qk` | int 0–99 | required |  |

Reply: `DQK,<favorites_qk>,<system_qk>,<S0>,...,<S99>`

Reply: `DQK,<S0>,...,<S99>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `S0..S99` | flags ×100 | required | 0 the key does not exist, 1 exists and disabled, 2 exists and enabled [RC2 p.6]. |

- Answers NG inside a menu (SDS100 1.23.15).

### `DQK,<favorites_qk>,<system_qk>,<S0>,...,<S99>` (set)

Effect: **setting**. Requires: not-in-menu

| Field | Shape | | Meaning |
|---|---|---|---|
| `favorites_qk` | int 0–99 | required |  |
| `system_qk` | int 0–99 | required |  |
| `S0..S99` | flags ×100 | required | Digits 0, 1 or 2; a 0 is ignored by the radio [RC2 pp.6-7]. |

Reply: `DQK,OK`

- The only remote route to department quick keys on the SDS100, which has no menu for them [MARKS SDS_100_200#dept_qk].

## History

- **X36 1.05**: Present with the same text (p.6).
- **RC001 0.01**: Carried into the SDS spec unchanged (p.6).
- **RC2 2.00**: No change since V0.01 (pp.6-7).

## Timing

- No DQK round trip was recorded.

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-29 | SDS100 1.23.15 | `DQK,<favorites_qk>,<system_qk> (outside a menu)` | `DQK followed by exactly 100 state digits, no scope prefix` | From session transcripts (03db7bc2), to re-check. (RESEARCH sources/sds100-observed.json) |
| 2026-09-29 | SDS100 1.23.15 | `DQK,<favorites_qk>,<system_qk> (inside a menu)` | `NG` | Same as FQK and SQK. (RESEARCH sources/sds100-observed.json) |

## Errata

- The printed get reply repeats the two scope keys before the states [RC2 pp.6-7]; the SDS100 sent the 100 states alone. Take the last 100 fields.
- Uniden's client writes 1/0 booleans rather than the 1/2 digits [RH536 RemoteCommand.cs].

## Notes

- File twin: the system's .hpd DQKs_Status D-Qkey_00-99 [FS2 p.24].
- The BCD396T ancestor is QGL (group quick lockout, 10 keys per system, program mode only); DQK is its 100-key, any-mode successor [RESEARCH rosetta.md].

## Sources

- RC2 p.6
- RC200 p.6
- RC001 p.6
- X36 p.6
- RADIO 2026-09-29 fw 1.23.15 (sds100-observed.json#SQK and #FQK)
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- RH536 RemoteCommand.cs
- MARKS SDS_100_200#dept_qk
- FS2 p.24
