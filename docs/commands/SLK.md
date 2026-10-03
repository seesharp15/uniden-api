# `SLK` — Search or system lockout, probably

SLK is recognised by the parser but its purpose and argument list are unknown.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | inferred |
| Effect (worst form) | read-only |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers on the owner's radio (2026-09-28 walk or later session) |
| SDS150 | · unknown |  | also present |

## Forms

### `SLK` (main)

Effect: **read-only**

Reply: `SLK,ERR`

## Notes

- undocumented catalog: Lockout (L/O) is core Uniden vocabulary. Safe to read, but avoid writes -- if this is lockout it would modify your favourites lists.
- interactions: Reading: Search or system lockout (guess, low-medium); avoid writes
- open: Probe SLK with zero to three fields and read state back (research/tools/probe_effect.py).

## Sources

- RESEARCH undocumented-commands.md
- RESEARCH rosetta.md#slk
- WEB github/readmes/albeebe_radiocli_research_protocol.md
