# `SLK` — Search or system lockout, probably

Recognised by the parser; its arguments and purpose are not established.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | inferred |
| Effect (worst form) | read-only |
| Reply classes seen | `CMD,ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers SLK,ERR to the no-field and one-field forms, so the parser knows it; arguments not established |
| SDS150 | ◔ reported |  | radiocli: refuses a bare call with ERR |

## Forms

### `SLK` (main)

Effect: **read-only**

Reply: `SLK,ERR`

## Notes

- Guess: a lockout command, since L/O is core Uniden vocabulary (untested).
- New since 1.03.01 (absent from rbn's 2018 sieve).
- Read-only probing only, because a write could change the favorites lists.

## Sources

- RESEARCH undocumented-commands.md
- RESEARCH rosetta.md#slk
- WEB github/readmes/albeebe_radiocli_research_protocol.md
