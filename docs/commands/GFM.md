# `GFM` — Enter FTP mode (SDS200)

GFM,UNIDEN puts the SDS200 into FTP mode, needed for FTP writes; EFM,UNIDEN ends it. The SDS100 has no FTP server and answers ERR to the bare form.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | conflicting |
| Effect (worst form) | setting |
| Reply classes seen | `CMD,ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | GFM,ERR to the bare form; no FTP server, so probably no useful effect; new since 1.03.01 |
| SDS150 | ◔ reported |  | radiocli: exists, ERR to a bare call |
| SDS200 | ◔ reported |  | ProScan author: send GFM,UNIDEN before an FTP write, EFM,UNIDEN after; read-only FTP downloads need no FTP mode |

## Forms

### `GFM,UNIDEN` (enter)

Effect: **setting**

Reply: `(enters FTP mode on the SDS200)`

Reply: `GFM,ERR`

- Bracket an FTP write with GFM,UNIDEN then EFM,UNIDEN on the SDS200.
- The bare GFM answers GFM,ERR, so the command exists but needs the UNIDEN argument.

## Errata

- The local catalog read GFM/EFM as Get/Enter Firmware Mode with EFM 'high risk'; the ProScan author documents them as FTP-mode toggles on the SDS200.

## Notes

- Pairs with EFM.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds200-ftp-setup-410963-p1.html
- RESEARCH rosetta.md#gfm
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH hub/notes/web-serial-and-hidden.md
