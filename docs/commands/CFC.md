# `CFC` — purpose unknown (undocumented)

CFC is recognised by the parser but its purpose and argument list are unknown.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | measured |
| Effect (worst form) | read-only |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS150 | · unknown |  | found in the 1.00.37 census |

## Forms

### `CFC` (main)

Effect: **read-only**

## Notes

- pitfalls: Unknown commands that answer OK to a bare call may change state invisibly
- pitfalls: Name not in the SDS100 1.23.15 walk; a bare ERR there may hide an arity requirement (serial.reply-classes)
- interactions: Reading: Unknown; acts rather than reports
- open: Does the SDS100 answer CFC with arguments?

## Sources

- WEB github/readmes/albeebe_radiocli_research_protocol.md
