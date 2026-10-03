# `PWR` — Signal power: RSSI and current frequency

Returns the RSSI in dBm and the frequency it was measured on; −999 when nothing is received.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | measured |
| Effect (worst form) | read-only |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers on the owner's radio (2026-09-28 walk or later session); answered on fw 1.03.01 (rbn's sieve, 2018) |
| SDS150 | · unknown |  | −999 with nothing to measure; the only numeric signal strength the protocol gives |

## Forms

### `PWR` (main)

Effect: **read-only**

Reply: `PWR,-88,00476200`

## Notes

- undocumented catalog: RSSI in dBm, then the tuned frequency. Documented as exactly this in the older BCD396/996 protocol, so the reading is reliable. Comma form returns PWR,ERR.
- reported by the owner (2026-10-01): PWR: PWR,-72,04701750
- reported by the owner: RSSI in dBm, then the frequency in the 8-digit 100 Hz format: 470.1750 MHz.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH rosetta.md#pwr
- RESEARCH sources/owner-notes-2026-10-01.json
- RESEARCH sources/rbn-sieve-fw10301.json
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB radioreference-forums/rssi-remote-command-436104-p1.html
