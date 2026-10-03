# `ESN` — Electronic serial number

Returns the radio's 14-digit serial number, its suffix and a trailing field.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | measured |
| Effect (worst form) | read-only |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers on the owner's radio (2026-09-28 walk or later session); answered on fw 1.03.01 (rbn's sieve, 2018); Suffix 113 on the owner's radio, 107 on rbn's; the Firmware Version screen shows `SN:<14 digits>-113`, so the suffix is part of the serial |
| SDS150 | · unknown |  | `ESN,<14 digits>,<3 chars>,1`; matches the identity file on the card |

## Forms

### `ESN` (main)

Effect: **read-only**

Reply: `ESN,<esn>,113,1`

## Notes

- undocumented catalog: Fourteen-digit serial number. The trailing 113 and 1 are unidentified; 113 may be a region or model code. Answers identically bare and with a comma.
- pitfalls: Treat the value as personal data; do not publish it
- interactions: SUS replies carry the ESN on networked models
- interactions: The TST,1 screen shows the ESN without the suffix
- open: Meaning of the trailing `1`.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#ESN)
- RESEARCH sources/rbn-sieve-fw10301.json
- WEB github/readmes/albeebe_radiocli_research_protocol.md
