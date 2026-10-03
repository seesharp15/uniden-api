# `GCS` — Read charge status

Reports battery charge state, voltage, capacity, current and temperature.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | conflicting |
| Documented in | RC2 2.00 |
| Effect (worst form) | read-only |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | Refused: 20/20 sends ERR/NG class on 1.23.15 (median 1.34 ms); rejected on 1.26.01 |
| SDS150 | ◐ documented |  | Works; also returned CST=8 and a sixth field (`,1202`) not in the spec |
| SDS200 | ◐ documented |  |  |
| BCD436HP | · unknown |  | not in X36 1.05 (2017); later x36 firmware untested |
| BCD536HP | · unknown |  | not in X36 1.05 (2017); later x36 firmware untested |

## Forms

### `GCS` (main)

Effect: **read-only**

Reply: `GCS,CST=<state>,VOLT=<mV>mV:<percent>%,CURR=<mA>mA,TEMP=<C>C`

## History

- **SDS spec V1.03**: Introduced (first documented in RC2).

## Errata

- Spec: no model restriction; SDS100 refuses it. SDS150 returns states and fields beyond the spec.

## Notes

- RC2 docs: This response explicitly ends in LF rather than CR. Current is signed; temperature can contain leading spaces. See operation-guide.md for all seven states.
- pitfalls: Ends in LF, not CR
- pitfalls: Do not assume the state table or the field count
- firmware: Spec V1.03 (2024-12-04)
- open: Does the SDS200 answer GCS? What do CST=8 and the sixth field mean?

## Sources

- RC2 p.12
- RC2 p.2
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#GCS)
- WEB github/readmes/stevenboyd78_sdsctl_docs_supported-models.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
