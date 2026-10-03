# `BBS` — Get/Set Broadcast Screen Band Settings

Get/Set Broadcast Screen Band Settings.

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

### `BBS,<index>` (get)

Effect: **read-only**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `index` | int 0–9 | required | band 1-9, or 0 for band 10 |

Reply: `BBS,<limit_l>,<limit_h>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `limit_l` | int 250000–13000000 | required | 100 Hz units: 25-1300 MHz |
| `limit_h` | int 250000–13000000 | required | 100 Hz units: 25-1300 MHz |

### `BBS,<index>,<limit_l>,<limit_h>` (set)

Effect: **setting**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `index` | int 0–9 | required | band 1-9, or 0 for band 10 |
| `limit_l` | int 250000–13000000 | optional | 100 Hz units: 25-1300 MHz |
| `limit_h` | int 250000–13000000 | optional | 100 Hz units: 25-1300 MHz |

Reply: `BBS,OK`

## Notes

- BCD396T: INDEX 1-9, 0 for 10; limits 250000-13000000 (25-1300 MHz).
- BCD396T category: Search / Close Call Settings; program mode only
- Family rule: frequencies are 8 digits with no decimal point, from the 1 GHz digit to the 100 Hz digit (08510125 = 851.0125 MHz).
- Family rule: one command at a time; wait for the reply before sending the next.
- Family rule (BCD396T pp. 7-8): bare ERR means a command format or value error; NG means the command exists but is not allowed in the current state; FER and ORER are framing and overrun errors on the link. The per-command pages omit these.
- Family rule for set forms: an empty field leaves that parameter unchanged, and the whole set is aborted if any field has a format error.
- Program mode only: enter with PRG, leave with EPG. In program mode the BCD396T shows 'Remote Mode' / 'Keypad Lock' and only the POWER and Function keys work.
- Lineage only: the SDS line does not answer this command (see models); recorded for the family's design, not as a target.

## Sources

- BCD396T p.29
- RESEARCH sources/bcd396t.json
- RESEARCH legacy/bcd396t.md (digest of the BCD396T spec: general rules, program mode, value tables)
