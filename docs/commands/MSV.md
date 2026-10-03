# `MSV` — Menu set value

Acts on the menu level shown: chooses an item by Index in a select menu, or enters text in an input menu.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | measured |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05 |
| Effect (worst form) | setting |
| Reply classes seen | `CMD,OK`, `none` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | Selection, On/Off toggles and number entry all used; a list toggle can answer late or not at all. |
| SDS150 | ◔ reported | 1.00.37 | Refused inside a colour picker; a duplicate frequency entry raised a popup that waits for ever (WEB radiocli oddities). |
| SDS200 | ◐ documented |  | RC200 p.11; sdsctl records the form from the spec only. |
| BCD436HP | ◐ documented |  | X36 p.11. |
| BCD536HP | ◐ documented |  | X36 p.11. |

## Forms

### `MSV,<reserved>,<item_index>` (select)

Effect: **setting**. Requires: in-menu

| Field | Shape | | Meaning |
|---|---|---|---|
| `reserved` | string | optional | [RSV]; no value defined in any version. Send it empty (MSV,,<value>). |
| `item_index` | int | required | The MenuItem Index from MSI, not its ordinal position; hidden items' Indexes also work [RF docs/live/sds100-behavior.md]. |

Reply: `MSV,OK`

- A submenu opens, a value is taken and the menu goes back one level, or an On/Off row flips, exactly as E would [RF docs/live/sds100-behavior.md].
- Choosing a favorites list in Select Lists to Monitor can start a list load; the reply then comes only when the load finishes, which can be a minute or two [RESEARCH ../NEXT.md].

### `MSV,<reserved>,<text>` (input)

Effect: **setting**. Requires: in-menu

| Field | Shape | | Meaning |
|---|---|---|---|
| `reserved` | string | optional |  |
| `text` | text | required | For TypeInput and TypeLocation levels; keep to MenuInput EnableKeys and MaxLength. A comma inside the value is sent as a TAB [RC2 p.10]. |

Reply: `MSV,OK`

- Takes the value directly in a number entry; the screen's first-digit-replaces rule does not apply [RF docs/live/sds100-behavior.md].

## History

- **X36 1.02**: 'Added description MSV' (p.2); X36 1.05 has the same form and comma-to-tab rule (p.11).
- **RC001 0.01**: Unchanged (pp.11-12).
- **RC2 2.00**: Unchanged (p.10).

## Timing

- A scan-list toggle may not be acknowledged until the list loads; the owner's service gives MSV a 506 ms acknowledgement window and abandons the late reply rather than closing the link, because an unanswered 3 s timeout used to drop the connection [RESEARCH ../NEXT.md].
- A large or nationwide list load silences GSI and the menu exit for a minute or two (owner's estimate); the real duration is deliberately unmeasured [RESEARCH ../NEXT.md; RF docs/live/sds100-behavior.md].

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-29 | SDS100 1.23.15 | `MSV,,<Index of an On/Off row> (Select Service Types, Select Lists to Monitor)` | `the row flips; MSI shows Value On/Off` | In one session the Select Service screen returned no items, MSV,1 set Selected without moving the cursor, and two KEY,E presses were needed to toggle a row. (RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md) |
| 2026-09-29 | SDS100 1.23.15 | `MSV,,<Index of a favorites list> (Select Lists to Monitor)` | `no reply within 3 s; the menu exit then reported 'MSB timed out after 3s'` | The toggle took effect once the list loaded; the timeout closed the connection in the old client. (RESEARCH sources/sds100-observed.json) |

## Reported

Seen by someone else on their hardware, or in notes this project does not treat as a source of truth; not repeated here yet.

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-29 | SDS100 1.23.15 | `MSV,,<text> (in a TypeInput number entry)` | `MSV,OK; the value taken and the menu back on the parent` | Recorded by the RadioFreq demo recorder. From RadioFreq's notes on the same radio; not a source of truth, so reported until repeated here. (RF docs/live/sds100-behavior.md) |
| 2026-09-29 | SDS100 1.23.15 | `MSV,,<hidden item Index> (Analyze, Band Defaults and similar entries that MSI omits)` | `MSV,OK; the hidden entry opens` | With the cursor on a hidden entry, MSI reports it in Value and Selected while its MenuItems skip that Index. From RadioFreq's notes on the same radio; not a source of truth, so reported until repeated here. (RF docs/live/sds100-behavior.md) |

## Errata

- The reserved field has no defined value in any version [X36 p.11; RC2 p.10]; the owner's library sends it empty.
- No general cancel or commit exists: a value is applied the moment MSV chooses it, and a text entry is applied the moment it is accepted [RC2 p.10].
- On the SDS150 a colour picker refuses MSV by name and by Index, so the knob is the only way to move it; and creating a channel on a frequency that already exists raises a 'Frequency Exists / Accept? (Y/N)' popup that is neither a menu nor transient, so MSI shows nothing and every later command goes unanswered until a key answers it [WEB radiocli oddities].

## Notes

- Never choose a value to explore; choose only the value already set when the effect must be seen (the RadioFreq recorder's rule) [RF docs/live/sds100-behavior.md].
- After a toggle that loads lists, poll GSI until it answers again before sending anything that must not time out.

## Sources

- RC2 p.10
- RC200 p.11
- RC001 p.11
- X36 p.11
- RADIO 2026-09-29 fw 1.23.15 (sds100-observed.json#MSB)
- RESEARCH ../NEXT.md
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- RF docs/live/sds100-behavior.md
- WEB github/readmes/albeebe_radiocli_research_oddities.md
