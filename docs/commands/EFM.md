# `EFM` — End FTP mode (SDS200)

EFM,UNIDEN ends the SDS200 FTP mode entered by GFM,UNIDEN. The SDS100 has no FTP server and answers ERR to the bare form.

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
| SDS100 | ● measured | 1.23.15 | EFM,ERR to the bare form; no FTP server |
| SDS150 | ◔ reported |  | radiocli: exists, ERR to a bare call |
| SDS200 | ◔ reported |  | ProScan author: EFM,UNIDEN leaves FTP mode after a write |

## Forms

### `EFM,UNIDEN` (leave)

Effect: **setting**

Reply: `(leaves FTP mode on the SDS200)`

Reply: `EFM,ERR`

- Sent after an FTP write that GFM,UNIDEN enabled.
- The bare EFM answers EFM,ERR, so the command exists but needs the UNIDEN argument.

## Errata

- The local catalog read EFM as 'Enter Firmware Mode, high risk'; the ProScan author documents it as the FTP-mode exit on the SDS200, which is harmless.

## Notes

- Pairs with GFM.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds200-ftp-setup-410963-p1.html
- RESEARCH rosetta.md#efm
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH hub/notes/web-serial-and-hidden.md
