# `AUF` — HomePatrol audio feed (tab-separated, checksummed)

Audio-feeding sub-commands that hand the radio's inner (replay) recordings to a PC file by file, deleting each after sending.

| | |
|---|---|
| Protocol | hp-tab |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | conflicting |
| Effect (worst form) | read-only |
| Reply classes seen | `ERR`, `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers on the owner's radio (2026-09-28 walk or later session); answered on fw 1.03.01 (rbn's sieve, 2018); Uniden's 'HomePatrol Audio Feeding Sample Program' connected but received no audio files (EricCottrell, owner) |
| HP-1 | · unknown |  | Documented; works only in scan mode; while enabled, REPLAY and USER REC are disabled |

## Forms

### `AUF` (main)

Effect: **read-only**

Reply: `AUF	ERR	471`

## Errata

- Designed for the HP-1; on the SDS100 the sample program got no files.

## Notes

- undocumented catalog: HomePatrol-1 protocol layer, tab-separat… (282 characters; display dump reduced to its shape)
- pitfalls: Feeding deletes each file from INNER REC after it is sent
- pitfalls: The owner's 'constant 471' was the checksum of an unchanging ERR reply
- open: Does `AUF⇥STS⇥ON⇥<sum>` succeed on the SDS100 with a correct checksum?
- reported by the owner (2026-10-01): AUF (walk): AUF	ERR	471
- reported by the owner (2026-10-01): byte sum of 'AUF\tERR\t': 471
- reported by the owner: Same checksum tra… (256 characters; display dump reduced to its shape)

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH rosetta.md#auf
- WEB p.16
- RESEARCH sources/owner-notes-2026-10-01.json
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#AUF)
- WEB github/readmes/albeebe_radiocli_research_protocol.md
