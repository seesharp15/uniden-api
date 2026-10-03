# `URC` — User record control

Reads whether user recording is running, and starts or stops it; failures come back with a four-digit code.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | measured |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05 |
| Effect (worst form) | setting |
| Reply classes seen | `data`, `CMD,OK`, `CMD,ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | Read at 1.4 ms median; still answers in program mode. |
| SDS150 | ◐ documented |  | RC2 p.9; radiocli lists the forms and codes. |
| SDS200 | ◐ documented |  | RC200 pp.9-10; sdsctl implements URC, URC,0 and URC,1 from the spec with synthetic fixtures (SDSCTL docs/advanced-protocol-research.md). Recordings land under audio/user_rec/ on the SDS200 FTP view. |
| BCD436HP | ◐ documented |  | X36 pp.9-10; Uniden's client sends URC,1 and URC,0 and shows the error text for codes 0001-0003 (RH536 RemoteCommand.cs). |
| BCD536HP | ◐ documented |  | X36 pp.9-10. |

## Forms

### `URC` (get)

Effect: **read-only**

Reply: `URC,<status>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `status` | enum {0, 1} | required | 0 stopped, 1 recording [RC2 p.9]. |

### `URC,<status>` (set)

Effect: **setting**

| Field | Shape | | Meaning |
|---|---|---|---|
| `status` | enum {0, 1} | required | 0 Stop, 1 Start [RC2 p.9]. |

Reply: `URC,OK`

Reply: `URC,ERR,<code>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `code` | enum {0001, 0002, 0003, 0004} | required | 0001 FILE ACCESS ERROR, 0002 LOW BATTERY, 0003 SESSION OVER LIMIT, 0004 RTC LOST [RC2 p.9]. |

- Starting writes WAV files to the card under the user-recording folder; it is the serial twin of Func + Replay [MAN p.20].
- 0004 means the clock is temporary; set it with DTM first [RC2 pp.8-9].

## History

- **X36 1.01**: 'Added description to URC command' (p.2); X36 1.05 lists the four error codes (pp.9-10).
- **RC001 0.01**: Unchanged (p.10).
- **RC2 2.00**: Unchanged (p.9).

## Timing

- Round trip: median 1.4 ms
- 20 reads on the SDS100 1.23.15 [RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md].

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `URC` | `URC,0` | Median 1.4 ms with recording off. No start or stop has been sent to the owner's radio. (RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md) |
| 2026-09-28 | SDS100 1.23.15 | `URC (in program mode, after PRG)` | `unchanged URC reply` | One of the commands that keep working after PRG. (RESEARCH sources/sds100-observed.json) |

## Errata

- Uniden's x36 client knows only codes 0001-0003 and shows a generic message for others, although X36 1.05 already lists 0004 RTC LOST [RH536 RemoteCommand.cs; X36 p.10].
- The session limit behind 0003 and what counts as a session are not defined in any version.

## Notes

- This controls recording only; no serial command downloads the audio. Files are reachable by Mass Storage, or by FTP on the SDS200 under audio/user_rec/ [WEB radioreference-forums/sds200-ftp-setup-410963-p1.html].
- Large numbers of recordings are a known crash cause; move them off the card regularly [WEB radioreference-forums/debug-file-strange-issue-374761-p1.html].
- The x36 Remote Command Plan v0.17 documents the same command and codes 0001-0003 [PLAN017 p.11].
- File twin: profile.cfg RecordingOption User Rec, which real radios do not write [FS2 pp.24-25].

## Sources

- RC2 p.9
- RC200 p.9
- RC001 p.10
- X36 p.9
- PLAN017 p.11
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#PRG)
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- RH536 RemoteCommand.cs
- SDSCTL docs/advanced-protocol-research.md
- WEB radioreference-forums/sds200-ftp-setup-410963-p1.html
- WEB radioreference-forums/debug-file-strange-issue-374761-p1.html
- MAN p.20
- FS2 p.24
