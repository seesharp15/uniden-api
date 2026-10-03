# `MSV` — Set menu selection/input

Selects an item in a select menu (by index) or enters text in an input menu.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | documented |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05 |
| Effect (worst form) | setting |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  |  |
| SDS150 | ◐ documented |  |  |
| SDS200 | ◐ documented |  |  |
| BCD436HP | ◐ documented |  | X36 1.05 |
| BCD536HP | ◐ documented |  | X36 1.05 |

## Forms

### `MSV,<reserved>,<value>` (main)

Effect: **setting**

| Field | Shape | | Meaning |
|---|---|---|---|
| `reserved` | string | required |  |
| `value` | string | required |  |

Reply: `MSV,OK`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Notes

- RC2 docs: For selection use the item index; for input use the entered text. Replace comma with tab. Reserved field is undefined; library defaults to empty and permits override.
- pitfalls: Refused inside a colour picker, by name and by index (SDS150)
- pitfalls: A list toggle in Select Lists to Monitor may not answer until the list loads; the project gives MSV a 506 ms acknowledgement window and abandons late replies
- pitfalls: Entering a duplicate frequency raises a 'Frequency Exists / Accept? (Y/N)' popup that waits for ever (SDS150)

## Sources

- RC2 p.10
- X36 p.3 (command list)
- RESEARCH ../NEXT.md
- WEB github/readmes/albeebe_radiocli_research_oddities.md
