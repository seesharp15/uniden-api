# `VER` — Firmware identification

Returns the main firmware version string.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | documented |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05, BCD396T 7.13 |
| Effect (worst form) | read-only |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | `VER,Version 1.23.15` on the owner's radio (observed 2026-10-01) |
| SDS150 | ◐ documented |  | `Version 1.00.37` |
| SDS200 | ◐ documented |  |  |
| BCD436HP | ◐ documented |  | X36 1.05 |
| BCD536HP | ◐ documented |  | X36 1.05 |
| HP-1 | · unknown |  | RMT⇥VERSION returns firmware, HPDB and help-file versions (serial.rmt-version) |

## Forms

### `VER` (main)

Effect: **read-only**

Reply: `VER,<version>`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Notes

- RC2 docs: Version text is shown as Version x.xx.xx; retain the entire string.
- pitfalls: Lower-case `ver` → ERR
- interactions: The front panel shows Main 1.23.15 and Sub 1.03.06; VER reports only the Main version; the Sub version and image checksums appear on the TST,1 screen
- interactions: Median round trip 2.0 ms
- BCD396T category: System information

## Sources

- RC2 p.4
- X36 p.3 (command list)
- BCD396T p.14
- RADIO 2026-10-01 fw 1.23.15 (sds100-observed.json#VER)
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#VER)
- RADIO 2026-10-01 fw 1.23.15 (sds100-observed.json#TST)
- WEB github/readmes/albeebe_radiocli_research_protocol.md
