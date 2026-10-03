# `FQK` — Favorites list quick keys

Reads or sets the enable state of the 100 favorites-list quick keys (0-99) in one line.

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
| SDS100 | ● measured | 1.23.15 | Answers NG inside a menu and in program mode; one write did not change which lists were scanned (session e152150c). |
| SDS150 | ◐ documented |  | RC2 p.6 covers the SDS150; radiocli lists the forms but logged no exchange. |
| SDS200 | ◐ documented |  | RC200 p.6; sdsctl implements read and write from the spec and synthetic fixtures, not hardware (SDSCTL docs/advanced-protocol-research.md). |
| BCD436HP | ◐ documented |  | X36 p.6; Uniden's RH-536HP client reads and writes it (RH536 RemoteCommand.cs). |
| BCD536HP | ◐ documented |  | X36 p.6. |

## Forms

### `FQK` (get)

Effect: **read-only**. Requires: not-in-menu

Reply: `FQK,<S0>,...,<S99>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `S0..S99` | flags ×100 | required | One digit per favorites-list quick key 0-99: 0 the key does not exist, 1 exists and disabled, 2 exists and enabled [RC2 p.6]. |

- Answers NG inside any menu and in program mode (SDS100 1.23.15); NG means 'invalid at this time'.

### `FQK,<S0>,...,<S99>` (set)

Effect: **setting**. Requires: not-in-menu

| Field | Shape | | Meaning |
|---|---|---|---|
| `S0..S99` | flags ×100 | required | Digits 0, 1 or 2 as in the reply. A 0 sent by the controller is ignored, so a write can only enable (2) or disable (1) keys that exist; it cannot create or delete one [RC2 p.6]. |

Reply: `FQK,OK`

- Whether a write changes which lists are scanned is unresolved: one SDS100 write did not, while the Select Lists to Monitor menu did (see errata).
- Read the line back after writing; OK is not confirmation on this radio.

## History

- **X36 1.05**: Present in the BCDx36HP spec with the same text as the SDS versions (p.6).
- **RC001 0.01**: Carried into the SDS spec unchanged (p.6).
- **RC2 2.00**: No change since V0.01; the revision table never mentions it (pp.2, 6).

## Timing

- No FQK round trip was recorded; comparable one-line reads on the SDS100 take 2-4 ms median [RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md].

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-29 | SDS100 1.23.15 | `FQK (inside a menu)` | `NG` | Same for SQK and DQK; state-gated, not a syntax error. From session transcripts (03db7bc2), to re-check. (RESEARCH sources/sds100-observed.json) |
| 2026-09-28 | SDS100 1.23.15 | `FQK (in program mode, after PRG)` | `NG` | Walk health check at send 21150; VOL, SQL, DTM, URC and GLT,FL still answered. (RESEARCH sources/sds100-observed.json) |
| 2026-09-28 | SDS100 1.23.15 | `FQK,<100 states> (write; session e152150c)` | `not logged` | The write did not toggle the scan lists; the Select Lists to Monitor menu path did. Which digit encoding the write used is not recorded. (RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md) |

## Errata

- The spec documents FQK as a set of quick-key states [RC2 p.6]; an SDS100 write (2026-09-28) did not change which lists were scanned while the menu path did. The manual says Select Lists to Monitor does not change FLQK status and a list set to No cannot be enabled by quick key [MAN p.31], so the quick key and the monitor flag may be two states (inferred).
- Uniden's x36 client writes 1 for on and 0 for off [RH536 RemoteCommand.cs]; on the SDS digits that means 'disable' and 'ignore'. The same client reads the reply as 100 booleans (non-zero = on), losing the 1/2 distinction.
- Quick-key toggles made on the radio are not pushed over serial; a client must poll FQK/SQK/DQK (ProScan's author, relayed) [WEB radioreference-forums/sds100-protocol-docs-373083-p2.html].

## Notes

- The three quick-key commands share one digit vocabulary; SQK and DQK scope by parent quick keys, never by RAM Index [RC2 pp.6-7].
- File twin: profile.cfg QuickKeys F-Qkey_00-99 [FS2 p.24].
- Open: is the FQK write ineffective on the SDS100, or does it act on quick keys while Select Lists to Monitor is a separate state? Experiment in hub answer Q-serial-0186 (save the reply, flip one position with the SDS digits, read back, restore).

## Sources

- RC2 p.6
- RC200 p.6
- RC001 p.6
- X36 p.6
- RADIO 2026-09-29 fw 1.23.15 (sds100-observed.json#FQK)
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#PRG)
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- RESEARCH hub/answers/serial-a.md (Q-serial-0186)
- WEB radioreference-forums/sds100-protocol-docs-373083-p2.html
- RH536 RemoteCommand.cs
- SDSCTL docs/advanced-protocol-research.md
- MAN p.31
- FS2 p.24
