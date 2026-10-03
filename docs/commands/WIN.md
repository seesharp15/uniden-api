# `WIN` — Window voltage: discriminator reading and frequency

Returns the discriminator window A/D value and the frequency; a test-mode command in the family spec.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | measured |
| Documented in | BCD396T 7.13 |
| Effect (worst form) | read-only |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers on the owner's radio (2026-09-28 walk or later session); answered on fw 1.03.01 (rbn's sieve, 2018) |

## Forms

### `WIN` (main)

Effect: **read-only**

Reply: `WIN,1,00476200`

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `WIN` | `WIN,1,00476200` | Matches the BCD396T layout: A/D value 1 (of 0-255), frequency 00476200 = 47.6200 MHz in the 8-digit 100 Hz format. PWR returned the same frequency. (RESEARCH sources/sds100-observed.json) |

## Notes

- undocumented catalog: Window voltage then frequency. Documented in BCD396XT/996XT. Useful alongside SQL and SQV. Comma form returns WIN,ERR.
- rbn: A/D 36 at 460.2750 MHz.
- BCD396T: A/D value 0-255 and the current frequency. Marked as a test-mode command.
- interactions: Tracks how far the signal sits from the passband centre (SDS150)
- interactions: PWR returned the same frequency
- BCD396T category: Test

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- BCD396T p.36
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#WIN)
- RESEARCH sources/rbn-sieve-fw10301.json
- RESEARCH legacy/bcd396t.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
