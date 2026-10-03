# `MSB` — Menu structure back

Goes up one menu level, or leaves the menu tree and returns to the previous mode.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | measured |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05 |
| Effect (worst form) | reversible |
| Reply classes seen | `CMD,OK`, `none` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | Exit timed at 0.22-0.26 s; drops out of the menu entirely on a Press Any Key screen. |
| SDS150 | ◔ reported | 1.00.37 | radiocli: the radio accepts the misspelt token and nothing else. |
| SDS200 | ◐ documented |  | RC200 p.11. |
| BCD436HP | ◐ documented |  | X36 p.11. |
| BCD536HP | ◐ documented |  | X36 p.11. |

## Forms

### `MSB,<reserved>,` (back)

Effect: **reversible**. Requires: in-menu

| Field | Shape | | Meaning |
|---|---|---|---|
| `reserved` | string | optional | [RSV]; no value defined. Send empty. |
| `return_level` | enum {} | required | Empty string: one level back, cursor on the entry it came from (like the Menu key) [RC2 p.10; RF docs/live/sds100-behavior.md]. |

Reply: `MSB,OK`

### `MSB,<reserved>,RETURN_PREVOUS_MODE` (exit)

Effect: **reversible**. Requires: in-menu

| Field | Shape | | Meaning |
|---|---|---|---|
| `reserved` | string | optional |  |
| `return_level` | enum {RETURN_PREVOUS_MODE} | required | Uniden's spelling, identical in every version; the radio accepts it and a corrected spelling would be a different token [X36 p.11; RC2 p.10]. |

Reply: `MSB,OK`

- Leaves the menu tree and returns to scanning (or whatever mode preceded the menu); GSI goes back from Menu tree to the scan mode.

## History

- **X36 1.02**: 'Added description MSB' (p.2); X36 1.05 already prints RETURN_PREVOUS_MODE (p.11).
- **RC001 0.01**: Unchanged (p.12).
- **RC2 2.00**: Unchanged (p.10).

## Timing

- MSB,,RETURN_PREVOUS_MODE leaves the menu in 0.22-0.26 s on the SDS100 1.23.15; the owner's service confirms the exit in 0.26 s [RESEARCH sources/sds100-observed.json#MSB; RESEARCH ../NEXT.md].
- After a list toggle the exit can wait on the load: one attempt reported 'MSB timed out after 3s', and a large list keeps the radio silent for a minute or two [RESEARCH sources/sds100-observed.json#MSB].

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-29 | SDS100 1.23.15 | `MSB,,RETURN_PREVOUS_MODE` | `MSB,OK; scanning resumed in 0.22-0.26 s` | From session transcripts (03db7bc2), to re-check; the 0.26 s exit was re-measured through the service on 2026-09-28. (RESEARCH sources/sds100-observed.json) |
| 2026-09-29 | SDS100 1.23.15 | `MSB,, (during a 'Press Any Key' screen)` | `the radio dropped out of the menu entirely` | Send KEY,.,P first to dismiss the screen, then MSB [RF docs/live/sds100-behavior.md]. (RESEARCH sources/sds100-observed.json) |

## Reported

Seen by someone else on their hardware, or in notes this project does not treat as a source of truth; not repeated here yet.

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-29 | SDS100 1.23.15 | `MSB,, (inside a submenu)` | `MSB,OK; the parent level with the cursor on the entry it came from` | Same as the Menu key; at the main menu the Menu key goes back to scanning. From RadioFreq's notes on the same radio; not a source of truth, so reported until repeated here. (RF docs/live/sds100-behavior.md) |

## Errata

- RETURN_PREVOUS_MODE is a misspelling carried from X36 1.05 through V2.00 and required on the wire [X36 p.11; RC2 p.10].
- The reserved field has no defined value [RC2 p.10].

## Notes

- Front-panel equivalents: Menu goes up a level, soft key 1 or Avoid leaves the menu [MAN p.31; RF docs/live/sds100-behavior.md]; never press Avoid to test anything while scanning.
- An unanswered MSB holds the serial transaction for its whole timeout; keep its timeout short and poll GSI afterwards when a list load is possible [RESEARCH ../NEXT.md].

## Sources

- RC2 p.10
- RC200 p.11
- RC001 p.12
- X36 p.11
- RADIO 2026-09-29 fw 1.23.15 (sds100-observed.json#MSB)
- RESEARCH ../NEXT.md
- RF docs/live/sds100-behavior.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- MAN p.31
