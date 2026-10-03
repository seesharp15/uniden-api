# `PST` — Push status, the push-mode twin of STS

Returns an STS/GST-shaped display dump; despite the P prefix it does not stream.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | conflicting |
| Effect (worst form) | read-only |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers on the owner's radio (2026-09-28 walk or later session) |

## Forms

### `PST` (main)

Effect: **read-only**

Reply: `PST,00001010100000000,              Sep2… (504 characters; display dump reduced to its shape)`

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-29 | SDS100 1.23.15 | `PST` | `PST,00001010100000000,<17 text/style pairs>,1,OFF,3,,,,,,,,,` | An STS-shaped display dump. Whether it pushes frames unprompted is untested. (RESEARCH sources/sds100-observed.json) |

## Errata

- Local reading: the push twin of STS, untested as a push. SDS150: byte-for-byte the same 29 fields as GST, and nothing streamed in 5 s. On the SDS100 the 12-field tail (`1,OFF,3,…`) is STS-shaped, not GST-shaped.

## Notes

- undocumented catalog: Captured from the physical SDS100 on 29 … (584 characters; display dump reduced to its shape)
- interactions: The form bitfield marks the three large-font lines (system, channel, scan state); line 16 holds the reversed soft-key labels
- firmware: New since 1.03.01 (absent from rbn's sieve)
- open: Send PST and keep reading without sending while changing something on the radio.

## Sources

- RESEARCH undocumented-commands.md
- RADIO 2026-09-29 fw 1.23.15 (sds100-observed.json#PST)
- WEB github/readmes/albeebe_radiocli_research_protocol.md
