# `SGP` — SAME group settings (family); refuses on the SDS

In the BCD396T family, Get/Set SAME group settings in program mode. On the SDS100 the walk got bare ERR to both forms; on the SDS150 it refuses every argument shape tried.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | inferred |
| Documented in | BCD396T 7.13 |
| Effect (worst form) | setting |
| Reply classes seen | `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | × absent | 1.23.15 | bare ERR to the no-field and one-field walk forms |
| SDS150 | ◔ reported |  | radiocli: SGP,ERR to every shape tried; a real command with an unguessed argument list |

## Forms

### `SGP,<same_index>` (get)

Effect: **read-only**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `same_index` | int 1–5 | required |  |

Reply: `SGP,<name>,<fips1>,...,<fips8>`

- BCD396T meaning; FIPS are 6 digits or dashes for none.

### `SGP,<same_index>,<name>,<fips1>,...,<fips8>` (set)

Effect: **setting**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `same_index` | int 1–5 | required |  |

Reply: `SGP,OK`

## Notes

- The family form is program-mode only; whether the SDS keeps it is unknown.
- Probe SGP with zero to three fields and read the state back.

## Sources

- BCD396T p.33
- RESEARCH rosetta.md#sgp
- RESEARCH undocumented-commands.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH legacy/bcd396t.md
