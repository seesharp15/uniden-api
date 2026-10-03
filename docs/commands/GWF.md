# `GWF` — Read FFT values

Returns one frame of 240 FFT values.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | documented |
| Documented in | RC2 2.00, RC200 1.02 |
| Effect (worst form) | read-only |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  |  |
| SDS150 | ◐ documented |  |  |
| SDS200 | ◐ documented |  | Each `GWF,1,ON` returns one fresh frame of 240 lowercase-hex values; not a push stream; polled every 250 ms in sdsctl (fw 1.26.01); about 4 fps in other tools (2E0LXY) |
| BCD436HP | · unknown |  | not in X36 1.05 (2017); later x36 firmware untested |
| BCD536HP | · unknown |  | not in X36 1.05 (2017); later x36 firmware untested |

## Forms

### `GWF,<type>,<on_off>` (main)

Effect: **read-only**

| Field | Shape | | Meaning |
|---|---|---|---|
| `type` | string | required |  |
| `on_off` | string | required |  |

Reply: `GWF,<data1>,...,<data240>,`

## History

- **SDS spec V1.01**: Introduced (first documented in RC200).

## Notes

- RC2 docs: The type value is only stated in the neighboring PWF section. Library defaults type to 1 as an interpretation. Trailing empty field is preserved.
- pitfalls: V2.00 dropped the `1` before 'Displayed FFT (240)'; V1.02 documents it
- pitfalls: Value units not stated; hex observed (SDS200)
- interactions: Context for the frame (centre, span, marker, FFT area) is in GST and WaterfallBand/WaterfallSettings

## Sources

- RC2 p.11
- RC200 p.12
- WEB github/readmes/stevenboyd78_sdsctl_docs_advanced-protocol-research.md
- WEB github/2E0LXY_SDS200.html
