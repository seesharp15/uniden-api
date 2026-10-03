# `URC` — Read/write user recording state

Reads, starts or stops user recording.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | documented |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05 |
| Effect (worst form) | setting |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  |  |
| SDS150 | ◐ documented |  |  |
| SDS200 | ◐ documented |  |  |
| BCD436HP | ◐ documented |  | X36 1.05 |
| BCD536HP | ◐ documented |  | X36 1.05 |

## Forms

### `URC` (get)

Effect: **read-only**

Reply: `URC,<status>`

Reply: `URC,OK`

Reply: `URC,ERR,<code>`

### `URC,<status>` (set)

Effect: **setting**

| Field | Shape | | Meaning |
|---|---|---|---|
| `status` | enum {} | required | seed: fill the value set |

Reply: `URC,<status>`

Reply: `URC,OK`

Reply: `URC,ERR,<code>`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Notes

- RC2 docs: 0 stop, 1 start. Errors 0001 file access, 0002 low battery, 0003 session limit, 0004 RTC lost. This controls recording, not audio download.
- pitfalls: Recording counts are a known crash cause; move recordings off regularly
- interactions: Recordings go to the card (`audio/user_rec/<session>/*.wav` on the SDS200 FTP view)
- interactions: Median 1.4 ms; works in program mode

## Sources

- RC2 p.9
- X36 p.3 (command list)
- WEB p.11
- MAN p.20
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
