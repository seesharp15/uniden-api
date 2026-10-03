# `esn` — short serial number

Lower-case twin of ESN: returns the 14-digit serial with no suffix or trailing field.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | measured |
| Effect (worst form) | read-only |
| Reply classes seen | `ERR`, `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◔ reported |  | answered on fw 1.03.01 (rbn's sieve, 2018) |

## Forms

### `esn` (main)

Effect: **read-only**

Reply: `esn,383260880*****`

## Notes

- rbn: Lower case gives a shorter reply, with no suffix or trailing field.

## Sources

- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RADIO 2026-10-01 fw 1.23.15 (sds100-observed.json#esn)
- RESEARCH sources/rbn-sieve-fw10301.json
