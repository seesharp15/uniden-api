# `DLC` — A counter or flag, possibly download progress

Returns a single value, 0 at rest; purpose unknown.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | inferred |
| Effect (worst form) | read-only |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers on the owner's radio (2026-09-28 walk or later session); answered on fw 1.03.01 (rbn's sieve, 2018) |
| SDS150 | · unknown |  | `DLC,0` while scanning |

## Forms

### `DLC` (main)

Effect: **read-only**

Reply: `DLC,0`

## Notes

- undocumented catalog: Returns 0 at rest.… (217 characters; display dump reduced to its shape)
- open: Read before and after file or firmware operations to see whether it moves (guess: download count) [RESEARCH undocumented-commands.md].

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH rosetta.md#dlc
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH sources/rbn-sieve-fw10301.json
