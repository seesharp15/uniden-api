# `PWR` — Signal power: RSSI and current frequency

Returns the received signal strength in dBm and the frequency it was measured on; -999 dBm when nothing is being received.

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
| SDS100 | ● measured | 1.23.15 | Active on 1.03.01 and 1.23.15 |
| SDS150 | ◔ reported |  | radiocli: -999 with no signal; the only numeric signal strength the protocol exposes |
| SDS200 | ◔ reported |  | community RSSI thread; STS also carries RSSI while receiving |

## Forms

### `PWR` (get)

Effect: **read-only**

Reply: `PWR,<dbm>,<freq>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `dbm` | int | required |  |
| `freq` | freq-hz | required | 8-digit 100 Hz units |

- -999 in the dBm field when there is no signal.
- The comma form PWR, answers bare PWR,ERR.

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `PWR` | `PWR,-88,00476200` | RSSI -88 dBm at 47.6200 MHz (8-digit 100 Hz format); WIN returned the same frequency. (RESEARCH fuzz/runs/fuzz20-interesting.txt) |
| 2026-10-01 | SDS100 1.23.15 | `PWR` | `PWR,-72,04701750` | RSSI -72 dBm at 470.1750 MHz. (RESEARCH sources/owner-notes-2026-10-01.json) |

## Notes

- Documented as this shape in the older BCD396/996 family, so the RSSI reading is reliable.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH rosetta.md#pwr
- RESEARCH sources/owner-notes-2026-10-01.json
- RESEARCH sources/rbn-sieve-fw10301.json
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB radioreference-forums/rssi-remote-command-436104-p1.html
