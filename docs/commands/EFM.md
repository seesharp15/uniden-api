# `EFM` — Enter firmware mode; HIGH RISK

Enter firmware mode; HIGH RISK.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | inferred |
| Effect (worst form) | hazardous |
| Hazard | writes-card |
| Deny list | yes: the library refuses it unless the caller opts in |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers on the owner's radio (2026-09-28 walk or later session) |

## Forms

### `EFM` (main)

Effect: **hazardous**

Reply: `EFM,ERR`

## Notes

- undocumented catalog: E+FM, and PRG proves this protocol has m… (264 characters; display dump reduced to its shape)
- Preliminary FTP/firmware mode; refused on the SDS100.

## Sources

- RESEARCH undocumented-commands.md
