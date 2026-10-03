# `SQK` — System quick keys

Reads or sets the 100 system quick-key states (0-99) under one favorites-list quick key.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | conflicting |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05 |
| Effect (worst form) | setting |
| Reply classes seen | `data`, `CMD,OK`, `NG` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | Outside a menu the reply carried exactly 100 states and no scope prefix; NG inside a menu. |
| SDS150 | ◐ documented |  | RC2 p.6; radiocli lists the read form only. |
| SDS200 | ◐ documented |  | RC200 p.6. |
| BCD436HP | ◐ documented |  | X36 p.6; Uniden's RH-536HP client reads and writes it (RH536 RemoteCommand.cs). |
| BCD536HP | ◐ documented |  | X36 p.6. |

## Forms

### `SQK,<favorites_qk>` (get)

Effect: **read-only**. Requires: not-in-menu

| Field | Shape | | Meaning |
|---|---|---|---|
| `favorites_qk` | int 0–99 | required | The favorites list's quick key (not its Index). |

Reply: `SQK,<favorites_qk>,<system_qk>,<S0>,...,<S99>`

Reply: `SQK,<S0>,...,<S99>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `S0..S99` | flags ×100 | required | 0 the key does not exist, 1 exists and disabled, 2 exists and enabled [RC2 p.6]. |

- Answers NG inside a menu (SDS100 1.23.15).

### `SQK,<favorites_qk>,<S0>,...,<S99>` (set)

Effect: **setting**. Requires: not-in-menu

| Field | Shape | | Meaning |
|---|---|---|---|
| `favorites_qk` | int 0–99 | required |  |
| `S0..S99` | flags ×100 | required | Digits 0, 1 or 2; a 0 is ignored by the radio [RC2 p.6]. |

Reply: `SQK,OK`

- Uniden's client builds this line with 1/0 booleans, not the SDS 1/2 digits [RH536 RemoteCommand.cs].

## History

- **X36 1.05**: Present with the same text, including the extra SYS_QK in the printed get reply (p.6).
- **RC001 0.01**: Carried into the SDS spec unchanged (p.6).
- **RC2 2.00**: No change since V0.01 (p.6).

## Timing

- No SQK round trip was recorded.

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-29 | SDS100 1.23.15 | `SQK,<favorites_qk> (outside a menu)` | `SQK followed by exactly 100 state digits, no scope prefix` | Contradicts the printed reply and the public errata's '101 or 102 fields'. From session transcripts (03db7bc2, 02:49Z), to re-check. (RESEARCH sources/sds100-observed.json) |
| 2026-09-29 | SDS100 1.23.15 | `SQK,<favorites_qk> (inside a menu)` | `NG` | Same as FQK and DQK. (RESEARCH sources/sds100-observed.json) |

## Errata

- The get reply is printed with an extra [SYS_QK] field that the request lacks, identically in X36 1.05, V0.01, V1.02 and V2.00 [X36 p.6; RC001 p.6; RC200 p.6; RC2 p.6]. The SDS100 answered exactly 100 states with no prefix. docs/errata.md's 'accept 101 or 102 fields' rule is therefore wrong for this radio; a parser should take the last 100 fields.
- Uniden's client accepts any reply with at least 101 fields and reads fields 1-100, which also tolerates the printed form [RH536 RemoteCommand.cs].

## Notes

- File twin: f_list.cfg S-Qkey_00-99 per list [FS2 p.29].
- Open: capture one full SQK reply with the favorites quick key it was asked for, to settle whether any prefix ever appears.

## Sources

- RC2 p.6
- RC200 p.6
- RC001 p.6
- X36 p.6
- RADIO 2026-09-29 fw 1.23.15 (sds100-observed.json#SQK and #FQK)
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- RH536 RemoteCommand.cs
- FS2 p.29
