# `LCR` — Location and range

Reads or sets the latitude, longitude and range used for database and location-based scanning.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | measured |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05 |
| Effect (worst form) | setting |
| Reply classes seen | `data`, `CMD,OK`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | Read at 2.3 ms median; answers ERR in program mode. |
| SDS150 | ◐ documented |  | RC2 pp.8-9; radiocli lists the forms. |
| SDS200 | ◐ documented |  | RC200 p.9. |
| BCD436HP | ◐ documented |  | X36 p.9; Uniden's RH-536HP client writes LCR,<lat>,<lon>,<range> from its Location form (RH536 RemoteCommand.cs). |
| BCD536HP | ◐ documented |  | X36 p.9. |

## Forms

### `LCR` (get)

Effect: **read-only**

Reply: `LCR,<latitude>,<longitude>,<range>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `latitude` | decimal | required | 'degree format' [RC2 p.9]; sign convention and precision not stated. |
| `longitude` | decimal | required | 'degree format'; North America needs N and W, which the manual enters as letters on the radio [MAN p.55]. |
| `range` | decimal | required | Units not stated; the menu's Set Range is 0-50 miles [MAN p.26]. |

- Answers ERR in program mode (SDS100 1.23.15).

### `LCR,<latitude>,<longitude>,<range>` (set)

Effect: **setting**

| Field | Shape | | Meaning |
|---|---|---|---|
| `latitude` | decimal | required |  |
| `longitude` | decimal | required |  |
| `range` | decimal | required |  |

Reply: `LCR,OK`

- Changes which Full Database objects are in range; no set has been captured on the owner's radio. Uniden's client passes the three values through as strings [RH536 RemoteCommand.cs].

## History

- **X36 1.05**: Same three fields, 'degree format' (p.9).
- **RC001 0.01**: Unchanged (p.10).
- **RC2 2.00**: Unchanged (pp.8-9).

## Timing

- Round trip: median 2.3 ms
- 20 reads on the SDS100 1.23.15 [RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md].

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `LCR` | `LCR,<latitude>,<longitude>,<range> (values withheld: owner location)` | Median 2.3 ms. The wire format of the three values was not transcribed; only the reply shape and timing are recorded. (RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md) |
| 2026-09-28 | SDS100 1.23.15 | `LCR (in program mode, after PRG)` | `ERR (exact shape not logged)` | Refused alongside SVC; VOL, SQL, DTM, URC and GLT,FL kept answering. (RESEARCH sources/sds100-observed.json) |

## Errata

- Units, decimal precision and the sign convention of latitude and longitude are not stated in any version; the range's unit and limits are absent [X36 p.9; RC2 p.9]. The manual gives 0-50 miles for Set Range [MAN p.26].
- The program-mode refusal is recorded only as 'ERR'; whether bare or LCR,ERR was not logged.

## Notes

- File twin: profile.cfg CurrentLocation latitude, longitude, Range [FS2 pp.21-22].
- A host could feed a phone's or receiver's position through LCR instead of a GPS on the serial port (inferred use); the serial-port baud setting is shared with GPS input.
- Open: the exact wire format of the three values (decimal degrees with sign, or letters) and the range unit; a read is harmless but its values must stay out of the record.

## Sources

- RC2 p.8
- RC200 p.9
- RC001 p.10
- X36 p.9
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#PRG)
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- RH536 RemoteCommand.cs
- MAN p.26
- MAN p.55
- FS2 p.21
