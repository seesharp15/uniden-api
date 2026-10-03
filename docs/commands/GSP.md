# `GSP` — Purpose unknown (undocumented)

GSP is recognised by the SDS150 parser but its purpose and argument list are unknown.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | reported |
| Effect (worst form) | read-only |
| Reply classes seen | `CMD,ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | · unknown |  | not distinguished in the 1.23.15 letters-only walk; a bare ERR there would hide an arity requirement |
| SDS150 | ◔ reported |  | radiocli: refuses a bare call with ERR, so it exists and takes arguments |

## Forms

### `GSP` (main)

Effect: **read-only**

Reply: `GSP,ERR`

## Notes

- Refuses a bare call, so it takes arguments that have not been guessed.
- Does the SDS100 answer GSP with arguments? Untested.

## Sources

- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH hub/notes/web-serial-and-hidden.md
