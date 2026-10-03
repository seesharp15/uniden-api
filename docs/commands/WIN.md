# `WIN` — Window voltage: discriminator reading and frequency

Returns the discriminator window A/D value (0-255) and the current frequency; a test-mode command in the family spec.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | measured |
| Documented in | BCD396T 7.13 |
| Effect (worst form) | read-only |
| Reply classes seen | `data`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | Active on 1.03.01 and 1.23.15 |
| SDS150 | ◔ reported |  | radiocli: tracks how far the signal sits from the passband centre |

## Forms

### `WIN` (get)

Effect: **read-only**

Reply: `WIN,<ad>,<freq>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `ad` | int 0–255 | required |  |
| `freq` | freq-hz | required | 8-digit 100 Hz units |

- The comma form WIN, answers bare WIN,ERR.

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `WIN` | `WIN,1,00476200` | A/D 1 of 0-255 at 47.6200 MHz; matches the BCD396T layout. (RESEARCH sources/sds100-observed.json) |

## Notes

- The BCD396T spec marks WIN a test-mode command, which is why TST sits near it in the family.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- BCD396T p.36
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#WIN)
- RESEARCH sources/rbn-sieve-fw10301.json
- RESEARCH legacy/bcd396t.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
