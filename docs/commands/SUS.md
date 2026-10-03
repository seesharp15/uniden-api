# `SUS` — Returns NOTHING; possibly suspend

Network discovery: broadcast `SUS,UNIDEN,SCANNER` and networked scanners reply with model, name, ESN and IP. Silent over USB on the SDS100.

| | |
|---|---|
| Protocol | remote |
| Status | preliminary (seed record, not yet reviewed) |
| Confidence | conflicting |
| Documented in | PLAN017 0.17 |
| Effect (worst form) | destructive |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply | none expected |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers on the owner's radio (2026-09-28 walk or later session); answered on fw 1.03.01 (rbn's sieve, 2018) |
| SDS150 | · unknown |  | Silent |
| SDS200 | · unknown |  | Discovery on the LAN (implied by UDP 50536 compatibility) |

## Forms

### `SUS` (main)

Effect: **destructive**

Reply: `(no reply at all)`

## History

- **RC Plan v0.17 (2015)**: Planned for the BCDx36HP and marked 'Delete' in the plan's index; absent from every published spec.

## Errata

- Local catalog: 'possibly SUSpend; treat as hostile'; Uniden's plan and client: discovery.

## Notes

- undocumented catalog: Accepted and answered nothing. Silence i… (248 characters; display dump reduced to its shape)
- rbn: NO RETURN DATA
- open: Does the SDS200 also answer SUS over its USB serial port? Is there a ScannerName setting?
- No reply over USB; it is the SDS200/x36 network discovery broadcast.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- WEB p.11
- WEB uniden-info/RH-536HP_mkII_code_src/RH-536HP_mkII_code_v0_02_12/RH-x36HP/SearchUnidenScanner.cs
- RESEARCH rosetta.md#sus
- WEB github/readmes/albeebe_radiocli_research_protocol.md
