# `SVC` — Service type settings

Reads or sets the scan flag of all 37 preset and 10 custom service types in one 47-field line.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | conflicting |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05 |
| Effect (worst form) | setting |
| Reply classes seen | `data`, `CMD,OK`, `CMD,ERR`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | Reads at 3.4 ms median while scanning; SVC,ERR inside any menu and ERR in program mode. |
| SDS150 | ◔ reported | 1.00.37 | radiocli read it; the flags disagreed with the radio's Select Service Types menu (unresolved). |
| SDS200 | ◐ documented |  | RC200 p.8; 2E0LXY's SDS200 client lists SVC among the commands it uses over UDP. |
| BCD436HP | ◐ documented |  | X36 p.8; Uniden's RH-536HP client reads and writes it (RH536 RemoteCommand.cs). |
| BCD536HP | ◐ documented |  | X36 p.8. |

## Forms

### `SVC` (get)

Effect: **read-only**. Requires: not-in-menu

Reply: `SVC,<PST1>,...,<PST37>,<CST1>,...,<CST10>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `PST1..PST37,CST1..CST10` | flags ×47 | required | One digit per slot in the wire order of enums.serviceTypes: 0 Off (not scanned), 1 On (scanned) [RC2 p.8]. Unused slots (PST5, 10, 18, 19, 27, 28, 35, 36) are present and should be written back unchanged [RC2 p.36]. |

- Answers SVC,ERR inside any menu, including the Select Service screen itself (SDS100 1.23.15).

### `SVC,<PST1>,...,<PST37>,<CST1>,...,<CST10>` (set)

Effect: **setting**. Requires: not-in-menu

| Field | Shape | | Meaning |
|---|---|---|---|
| `PST1..PST37,CST1..CST10` | flags → enums.serviceTypes ×47 | required | 47 digits, 0 or 1, in slot order [RC2 pp.7-8, 36]. |

Reply: `SVC,OK`

- Preserve the reserved slots from a prior read; the spec gives no rule for them [RC2 p.36].

## History

- **X36 1.05**: Present with the same grammar (p.8); its Service Type sheet is p.35.
- **RC001 0.01**: Grammar carried over (p.8); the SDS Service Type sheet is missing from the truncated V0.01 PDF.
- **RC200 1.02**: Service Type sheet present (p.34).
- **RC2 2.00**: No change (pp.7-8, 36).

## Timing

- Round trip: median 3.4 ms
- Median of 20 reads on the SDS100 1.23.15 [RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md].

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-29 | SDS100 1.23.15 | `SVC (inside any menu, including Select Service)` | `SVC,ERR` | Fine while scanning. From session transcripts (03db7bc2, 20:32Z), to re-check. (RESEARCH sources/sds100-observed.json) |
| 2026-09-28 | SDS100 1.23.15 | `SVC (in program mode, after PRG)` | `ERR (exact shape not logged)` | Walk health check; LCR also answered ERR and FQK NG. (RESEARCH sources/sds100-observed.json) |
| 2026-09-28 | SDS100 1.23.15 | `SVC (while scanning)` | `SVC,<47 digits>` | Median round trip 3.4 ms; the flag values are the owner's settings and are not recorded here. (RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md) |

## Errata

- The Service Type sheet labels the custom slots ST1-ST10 while the command grammar says CST1-CST10 [RC2 pp.8, 36]; same slots, two names.
- The wire order is the sheet's slot order, not the alphabetical order the Select Service Types menu shows [WEB github/readmes/albeebe_radiocli_research_protocol.md].
- On an SDS150 (1.00.37) the flags read back (on at positions 0, 1, 3, 8, 24, 28, 37) disagreed with what the menu displayed; unresolved [WEB github/readmes/albeebe_radiocli_research_protocol.md].
- The ERR seen in program mode is recorded only as 'ERR'; whether it was bare ERR or SVC,ERR was not logged.

## Notes

- Slot names and the eight unused slots are in enums.serviceTypes (from RC2 p.36; same in RC200 p.34 and X36 p.35).
- File twin: profile.cfg ServiceType Id01-Id37 and CustomServiceType Id01-Id10 [FS2 pp.22-23].
- Uniden's client parses the reply as 47 booleans and writes 1/0 [RH536 RemoteCommand.cs], consistent with the 0/1 digits here.

## Sources

- RC2 p.7
- RC200 p.8
- RC001 p.8
- X36 p.8
- RADIO 2026-09-29 fw 1.23.15 (sds100-observed.json#SVC)
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#PRG)
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB github/2E0LXY_SDS200.html
- RH536 RemoteCommand.cs
- FS2 p.22
