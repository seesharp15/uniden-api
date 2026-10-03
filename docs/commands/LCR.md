# `LCR` — Read/write location and range

Reads or sets the location (latitude, longitude) and range used for database and location-controlled scanning.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | documented |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05 |
| Effect (worst form) | setting |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  |  |
| SDS150 | ◐ documented |  |  |
| SDS200 | ◐ documented |  |  |
| BCD436HP | ◐ documented |  | X36 1.05 |
| BCD536HP | ◐ documented |  | X36 1.05 |

## Forms

### `LCR` (get)

Effect: **read-only**

Reply: `LCR,<latitude>,<longitude>,<range>`

### `LCR,<latitude>,<longitude>,<range>` (set)

Effect: **setting**

| Field | Shape | | Meaning |
|---|---|---|---|
| `latitude` | string | required |  |
| `longitude` | string | required |  |
| `range` | string | required |  |

Reply: `LCR,OK`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Notes

- RC2 docs: Latitude/longitude use degrees. Range unit, limits and precision are absent. Library validates geographic bounds and a nonnegative finite range.
- pitfalls: Units, precision and sign convention are not stated; North America needs N and W
- pitfalls: In program mode LCR → ERR
- interactions: Range in the menu is 0-50 miles
- interactions: Median 2.3 ms
- open: Range units and decimal precision on the wire.

## Sources

- RC2 p.8
- RC2 p.9
- X36 p.3 (command list)
- MAN p.26
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#PRG)
