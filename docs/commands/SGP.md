# `SGP` — purpose unknown (undocumented)

SGP is recognised by the parser but its purpose and argument list are unknown.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | measured |
| Documented in | BCD396T 7.13 |
| Effect (worst form) | reversible |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | × absent | 1.23.15 | bare ERR to the one- and two-field forms in the 2026-09-28 walk |
| SDS150 | · unknown |  | also present |

## Forms

### `SGP,[SAME_INDEX]` (form1)

Effect: **reversible**. Requires: program-mode

Reply: `SGP,[NAME],[FIPS1],...,[FIPS8]`

### `SGP,[SAME_INDEX],[NAME],[FIPS1],...,[FIPS8]` (form2)

Effect: **reversible**. Requires: program-mode

Reply: `SGP,OK`

## Notes

- BCD396T: SAME_INDEX 1-5; FIPS 6 digits or dashes for none.
- interactions: Reading: BCD396T SGP = Get/Set SAME Group Settings, program mode only
- open: Probe SGP with zero to three fields and read state back (research/tools/probe_effect.py).
- BCD396T category: Weather Settings; program mode only

## Sources

- BCD396T p.33
- RESEARCH rosetta.md#sgp
- RESEARCH undocumented-commands.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH legacy/bcd396t.md
