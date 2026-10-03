# `GRR` — Purpose unknown (undocumented)

GRR is recognised by the SDS150 parser but its purpose and argument list are unknown.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | reported |
| Effect (worst form) | read-only |
| Reply classes seen | `CMD,OK` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | · unknown |  | not distinguished in the 1.23.15 letters-only walk; a bare ERR there would hide an arity requirement |
| SDS150 | ◔ reported |  | radiocli: accepts a bare call and answers OK, so it acts rather than reports; nothing visible changed |

## Forms

### `GRR` (main)

Effect: **read-only**

Reply: `GRR,OK`

## Notes

- Answers OK to a bare call, like ALV, CFC and GRR; it acts but leaves no visible trace.
- Does the SDS100 answer GRR with arguments? Untested.

## Sources

- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH hub/notes/web-serial-and-hidden.md
