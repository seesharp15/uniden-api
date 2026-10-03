# `RMT` — HomePatrol remote/identity (tab-separated, checksummed)

Carrier command for the HP-1 remote sub-commands (status, program mode, holds, navigation, volume, squelch, attenuation, mode jump, replay, record, mute, avoids, raw data).

| | |
|---|---|
| Protocol | hp-tab |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | inferred |
| Effect (worst form) | read-only |
| Reply classes seen | `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers on the owner's radio (2026-09-28 walk or later session); answered on fw 1.03.01 (rbn's sieve, 2018); Active on 1.03.01 and 1.23.15; RMT MODEL and RMT VERSION both return the model (`RMT⇥MODEL⇥SDS100⇥1018`) |
| SDS150 | · unknown |  | `RMT⇥ERR⇥494` |

## Forms

### `RMT` (main)

Effect: **read-only**

Reply: `RMT	ERR	494`

## Notes

- undocumented catalog: HomePatrol-1 protocol layer, tab-separat… (284 characters; display dump reduced to its shape)
- reported by the owner (2026-10-01): RMT MODEL: RMT	MODEL	SDS100	1018
- reported by the owner (2026-10-01): RMT VERSION: the same model reply
- reported by the owner: HomePatrol-style command, tab-separated. VERSION returning the model may be a firmware quirk or may mean VERSION needs another argument.
- reported by the owner (2026-10-01): RMT (walk): RMT	ERR	494
- reported by the owner (2026-10-01): byte sum of 'RMT\tERR\t': 494
- reported by the owner (2026-10-01): byte sum of 'RMT\tMODEL\tSDS100\t': 1018
- reported by the owner: The trailing number is not an error code. It is a checksum: the decimal sum of every byte before it, including the final tab. This is the 'CRC' cdb,M toggles.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH rosetta.md#rmt
- RESEARCH sources/owner-notes-2026-10-01.json
- WEB p.5
- WEB github/readmes/albeebe_radiocli_research_protocol.md
