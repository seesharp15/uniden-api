# `esn` — Short serial number (lower case)

Lower-case twin of ESN: returns the serial with no suffix and no trailing field.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | measured |
| Effect (worst form) | read-only |
| Reply classes seen | `data`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | owner, 2026-10-01; mixed-case variants answered ERR, so case is not folded; also seen on 1.03.01 (rbn) |

## Forms

### `esn` (main)

Effect: **read-only**

Reply: `esn,<esn>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `esn` | string | required | the serial, masked here; no suffix or trailing field |

- Shorter than the upper-case ESN reply, which adds a suffix and a trailing flag.

## Notes

- Treat the value as personal data and never publish it.

## Sources

- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RADIO 2026-10-01 fw 1.23.15 (sds100-observed.json#esn)
- RESEARCH sources/rbn-sieve-fw10301.json
