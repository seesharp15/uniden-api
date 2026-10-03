# `CLC` — Get/Set Close Call Settings

Get/Set Close Call Settings.

| | |
|---|---|
| Protocol | bcd396t |
| Status | legacy |
| Confidence | documented |
| Documented in | BCD396T 7.13 |
| Effect (worst form) | setting |
| Reply classes seen | `CMD,OK`, `ERR`, `NG`, `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | × absent | 1.23.15 | bare ERR to the one- and two-field forms in the 2026-09-28 walk |

## Forms

### `CLC` (get)

Effect: **read-only**. Requires: program-mode

Reply: `CLC,<cc_mode>,<cc_override>,<altm>,<altb>,<altl>,<altp>,<cc_band>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `cc_mode` | string | required |  |
| `cc_override` | string | required |  |
| `altm` | enum {N, B, L, A} | required | alert mode |
| `altb` | string | required |  |
| `altl` | string | required |  |
| `altp` | enum {3, 5, 10, 15, 30, 45, 60, INF} | required | alert pause, seconds |
| `cc_band` | flags ×7 | required | from the left: VHF LOW1, VHF LOW2, AIR, VHF HIGH1, VHF HIGH2, UHF, 800 MHz+ |

### `CLC,<cc_mode>,<cc_override>,<altm>,<altb>,<altl>,<altp>,<cc_band>` (set)

Effect: **setting**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `cc_mode` | string | optional |  |
| `cc_override` | string | optional |  |
| `altm` | enum {N, B, L, A} | optional | alert mode |
| `altb` | string | optional |  |
| `altl` | string | optional |  |
| `altp` | enum {3, 5, 10, 15, 30, 45, 60, INF} | optional | alert pause, seconds |
| `cc_band` | flags ×7 | optional | from the left: VHF LOW1, VHF LOW2, AIR, VHF HIGH1, VHF HIGH2, UHF, 800 MHz+ |

Reply: `CLC,OK`

## Notes

- BCD396T: ALTM N/B/L/A; ALTP 3/5/10/15/30/45/60/INF s; CC_BAND 7 bits VHF LOW1, LOW2, AIR, VHF HIGH1, HIGH2, UHF, 800+.
- BCD396T category: Search / Close Call Settings; program mode only
- Family rule: one command at a time; wait for the reply before sending the next.
- Family rule (BCD396T pp. 7-8): bare ERR means a command format or value error; NG means the command exists but is not allowed in the current state; FER and ORER are framing and overrun errors on the link. The per-command pages omit these.
- Family rule for set forms: an empty field leaves that parameter unchanged, and the whole set is aborted if any field has a format error.
- Program mode only: enter with PRG, leave with EPG. In program mode the BCD396T shows 'Remote Mode' / 'Keypad Lock' and only the POWER and Function keys work.
- Lineage only: the SDS line does not answer this command (see models); recorded for the family's design, not as a target.

## Sources

- BCD396T p.31
- RESEARCH sources/bcd396t.json
- RESEARCH legacy/bcd396t.md (digest of the BCD396T spec: general rules, program mode, value tables)
