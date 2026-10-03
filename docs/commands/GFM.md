# `GFM` — Get firmware mode or version

On the SDS200, `GFM,UNIDEN` puts the scanner in FTP mode, needed for FTP writes; `EFM,UNIDEN` ends it. Both answer ERR to bare forms on the SDS100.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | conflicting |
| Effect (worst form) | read-only |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers on the owner's radio (2026-09-28 walk or later session); No FTP server; probably no useful effect (inferred) |
| SDS150 | · unknown |  | Both exist, ERR to a bare call |
| SDS200 | · unknown |  | FTP mode for writes; read-only downloads need no FTP mode |

## Forms

### `GFM` (main)

Effect: **read-only**

Reply: `GFM,ERR`

## Errata

- The local catalog read them as Get/Enter Firmware Mode, EFM 'HIGH RISK'; ProScan's author documents FTP mode.

## Notes

- undocumented catalog: G is Get, per GSI.… (203 characters; display dump reduced to its shape)
- firmware: New since 1.03.01

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds200-ftp-setup-410963-p1.html
- RESEARCH rosetta.md#gfm
- RESEARCH rosetta.md#efm
- WEB github/readmes/albeebe_radiocli_research_protocol.md
