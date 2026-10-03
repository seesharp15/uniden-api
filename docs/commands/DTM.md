# `DTM` — Date and time

Reads or sets the clock with a daylight-saving flag; the read also reports whether the real-time clock is valid.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | measured |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05 |
| Effect (worst form) | setting |
| Reply classes seen | `data`, `CMD,OK` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | Read at 2.2 ms median; still answers in program mode. |
| SDS150 | ◔ reported | 1.00.37 | radiocli read DTM,0,2026,8,5,18,21,26,1. |
| SDS200 | ◐ documented |  | RC200 p.9; 2E0LXY's client lists DTM among its UDP commands. |
| BCD436HP | ◐ documented |  | X36 p.9. |
| BCD536HP | ◐ documented |  | X36 p.9. |

## Forms

### `DTM` (get)

Effect: **read-only**

Reply: `DTM,<dst>,<YYYY>,<MM>,<DD>,<hh>,<mm>,<ss>,<rtc_status>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `dst` | int | required | DayLightSaving; encoding not stated. 1 seen on the SDS100, 0 on an SDS150; 1 = On, 0 = Off is the likely reading (inferred). |
| `YYYY` | int | required |  |
| `MM` | int 1–12 | required |  |
| `DD` | int 1–31 | required |  |
| `hh` | int 0–23 | required |  |
| `mm` | int 0–59 | required |  |
| `ss` | int 0–59 | required |  |
| `rtc_status` | enum {0, 1} | required | 0 RTC NG (temporary clock), 1 RTC OK [RC2 p.8]. |

- Numbers are not zero-padded on the SDS100.

### `DTM,<dst>,<YYYY>,<MM>,<DD>,<hh>,<mm>,<ss>` (set)

Effect: **setting**

| Field | Shape | | Meaning |
|---|---|---|---|
| `dst` | int | required | Encoding not stated; send back what the read returned unless changing it. |
| `YYYY` | int | required |  |
| `MM` | int 1–12 | required |  |
| `DD` | int 1–31 | required |  |
| `hh` | int 0–23 | required |  |
| `mm` | int 0–59 | required |  |
| `ss` | int 0–59 | required |  |

Reply: `DTM,OK`

- A write has one field fewer than the read; no set has been captured on the owner's radio.

## History

- **X36 1.01**: 'Added description to DTM command' (p.2); X36 1.05 has the same fields (p.9).
- **RC001 0.01**: Unchanged (p.9).
- **RC2 2.00**: Unchanged (p.8).

## Timing

- Round trip: median 2.2 ms
- 20 reads on the SDS100 1.23.15 [RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md].

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `DTM` | `DTM,1,2026,9,28,16,6,36,1` | Not zero-padded; RTC OK. The radio's clock ran about 14 minutes ahead of the host, consistently across DTM, PST and STS. From session transcripts, to re-check. (RESEARCH sources/sds100-observed.json) |
| 2026-09-28 | SDS100 1.23.15 | `DTM (in program mode, after PRG)` | `unchanged DTM reply` | One of the commands that keep working after PRG. (RESEARCH sources/sds100-observed.json) |

## Errata

- DayLightSaving has no documented encoding in any version [X36 p.9; RC001 p.9; RC200 p.9; RC2 p.8]. The menu setting is Daylight Saving On/Off [MAN p.39]; 1 = On is inferred from the two captures, not confirmed.
- Whether the time is local (time zone applied) or UTC is not stated; the SDS100 value matched the on-screen clock, which suggests local (inferred) [RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md].

## Notes

- A temporary clock (RTC NG) blocks JPM to discovery and WX alert, the AST Activity Log, and user recording (URC,ERR,0004) [RC2 pp.8-9, 29]; the backup battery charges only while the radio is on and lasts over a week [MARKS SDS_100_200#squelch].
- File twin: profile.cfg ClockOption (Daylight Save; Time Zone is menu-only) [FS2 pp.24-25].
- Open: DST encoding and local-versus-UTC; experiments in hub answers Q-serial-0225 and Q-serial-0229 (toggle Daylight Saving or Time Zone in the menu and re-read, then restore).

## Sources

- RC2 p.8
- RC200 p.9
- RC001 p.9
- X36 p.9
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#DTM and #PRG)
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB github/2E0LXY_SDS200.html
- MAN p.39
- MARKS SDS_100_200#squelch
- FS2 p.24
