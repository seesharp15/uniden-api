# `GS2` — Tagged screen read

Returns the GST screen with a caller-supplied tag echoed back, the only request identifier in the protocol.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | reported |
| Effect (worst form) | read-only |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | · unknown |  | never tried: the AAA-ZZZ walk sent letters only and GS2 ends in a digit |
| SDS150 | ◔ reported |  | radiocli (1.00.37): echoes any tag, then the GST fields |

## Forms

### `GS2,<tag>` (get)

Effect: **read-only**

| Field | Shape | | Meaning |
|---|---|---|---|
| `tag` | string | required | any string; echoed back |

Reply: `GS2,<tag>,<GST fields>`

- GST and STS refuse an argument; GS2 accepts one and echoes it, so replies can be matched on a shared port.
- A letters-only sweep cannot reach it, the same gap that hides the documented GW2.

## Notes

- Anything multiplexing the port should use GS2 and tag every request.

## Sources

- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH hub/notes/web-serial-and-hidden.md
