# `QGL` — Get/Set Group Quick Lockout

Get/Set Group Quick Lockout.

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

### `QGL,<sys_index>` (get)

Effect: **read-only**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `sys_index` | index | required |  |

Reply: `QGL,<quick_keys>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `quick_keys` | flags ×10 | required | 10 digits for the system's group quick keys: 0 unassigned, 1 on, 2 off |

### `QGL,<sys_index>,<quick_keys>` (set)

Effect: **setting**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `sys_index` | index | required |  |
| `quick_keys` | flags ×10 | optional | 10 digits for the system's group quick keys: 0 unassigned, 1 on, 2 off |

Reply: `QGL,OK`

## Notes

- BCD396T: Same 0/1/2 digits for the system's 10 group quick keys. SDS-era equivalent is DQK.
- BCD396T category: Scan Settings; program mode only
- Family rule: an index is a handle into the memory chain, 1 to about 7600, handed out by the radio; -1 means none, no more, or out of memory depending on the command.
- SDS-era equivalent: DQK.
- Family rule: one command at a time; wait for the reply before sending the next.
- Family rule (BCD396T pp. 7-8): bare ERR means a command format or value error; NG means the command exists but is not allowed in the current state; FER and ORER are framing and overrun errors on the link. The per-command pages omit these.
- Family rule for set forms: an empty field leaves that parameter unchanged, and the whole set is aborted if any field has a format error.
- Program mode only: enter with PRG, leave with EPG. In program mode the BCD396T shows 'Remote Mode' / 'Keypad Lock' and only the POWER and Function keys work.
- Lineage only: the SDS line does not answer this command (see models); recorded for the family's design, not as a target.

## Sources

- BCD396T p.19
- RESEARCH sources/bcd396t.json
- RESEARCH legacy/bcd396t.md (digest of the BCD396T spec: general rules, program mode, value tables)
