# `PWF` — Stream FFT values

Turns pushed waterfall FFT data on or off.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | documented |
| Documented in | RC2 2.00, RC200 1.02 |
| Effect (worst form) | reversible |
| Reply | none expected |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  |  |
| SDS150 | ◐ documented |  |  |
| SDS200 | ◐ documented |  | `PWF,1,ON` → `PWF,OK` (fw 1.26.01, UDP) |
| BCD436HP | · unknown |  | not in X36 1.05 (2017); later x36 firmware untested |
| BCD536HP | · unknown |  | not in X36 1.05 (2017); later x36 firmware untested |

## Forms

### `PWF,<fft_type>,<on_off>` (main)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `fft_type` | string | required |  |
| `on_off` | string | required |  |

Reply: `PWF,<data1>,...,<dataN>,`

## History

- **SDS spec V1.01**: Introduced (first documented in RC200).

## Notes

- RC2 docs: Type 1 is displayed FFT (240). ON/OFF spelling, cadence, magnitude units and acknowledgement are not defined. Caller supplies the on_off token explicitly.
- pitfalls: ON/OFF token spelling, cadence and amplitude units are not stated
- firmware: Spec 1.01 'Append Waterfall' (2023-12-11)
- open: Does PWF actually push frames on any model, or only arm GWF? sdsctl saw only `PWF,OK`.

## Sources

- RC2 p.11
- RC2 p.2
- RC200 p.12
- WEB github/readmes/stevenboyd78_sdsctl_docs_advanced-protocol-research.md
