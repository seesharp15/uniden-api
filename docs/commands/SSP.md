# `SSP` — Get/Set Service Search Settings

Get/Set Service Search Settings.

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

### `SSP,<srch_index>` (get)

Effect: **read-only**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `srch_index` | enum {1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12} | required | 1 Public Safety, 2 News, 3 HAM, 4 Marine, 5 Railroad, 6 Air, 7 CB, 8 FRS/GMRS, 9 Racing, 10 TV Broadcast, 11 FM Broadcast, 12 Special |

Reply: `SSP,<srch_index>,<dly>,<att>,<hld>,<lout>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `srch_index` | enum {1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12} | required | 1 Public Safety, 2 News, 3 HAM, 4 Marine, 5 Railroad, 6 Air, 7 CB, 8 FRS/GMRS, 9 Racing, 10 TV Broadcast, 11 FM Broadcast, 12 Special |
| `dly` | string | required |  |
| `att` | string | required |  |
| `hld` | string | required |  |
| `lout` | string | required |  |

### `SSP,<srch_index>,<dly>,<att>,<hld>,<lout>` (set)

Effect: **setting**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `srch_index` | enum {1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12} | required | 1 Public Safety, 2 News, 3 HAM, 4 Marine, 5 Railroad, 6 Air, 7 CB, 8 FRS/GMRS, 9 Racing, 10 TV Broadcast, 11 FM Broadcast, 12 Special |
| `dly` | string | optional |  |
| `att` | string | optional |  |
| `hld` | string | optional |  |
| `lout` | string | optional |  |

Reply: `SSP,OK`

## Notes

- BCD396T: 1 Public Safety, 2 News, 3 HAM, 4 Marine, 5 Railroad, 6 Air, 7 CB, 8 FRS/GMRS, 9 Racing, 10 TV, 11 FM, 12 Special.
- BCD396T category: Service Search Settings; program mode only
- Family rule: one command at a time; wait for the reply before sending the next.
- Family rule (BCD396T pp. 7-8): bare ERR means a command format or value error; NG means the command exists but is not allowed in the current state; FER and ORER are framing and overrun errors on the link. The per-command pages omit these.
- Family rule for set forms: an empty field leaves that parameter unchanged, and the whole set is aborted if any field has a format error.
- Program mode only: enter with PRG, leave with EPG. In program mode the BCD396T shows 'Remote Mode' / 'Keypad Lock' and only the POWER and Function keys work.
- Lineage only: the SDS line does not answer this command (see models); recorded for the family's design, not as a target.

## Sources

- BCD396T p.31
- RESEARCH sources/bcd396t.json
- RESEARCH legacy/bcd396t.md (digest of the BCD396T spec: general rules, program mode, value tables)
