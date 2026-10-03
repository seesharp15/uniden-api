# `TFQ` — Get/Set Trunk Frequency Info

Get/Set Trunk Frequency Info.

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

### `TFQ,<chn_index>` (get)

Effect: **read-only**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `chn_index` | index | required |  |

Reply: `TFQ,<frq>,<lcn>,<lout>,<rev_index>,<fwd_index>,<sys_index>,<grp_index>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `frq` | int | required | 8 digits, 1 GHz digit down to 100 Hz; 08510125 = 851.0125 MHz |
| `lcn` | string | required | ignored for Motorola and EDACS SCAT |
| `lout` | string | required |  |
| `rev_index` | index | required |  |
| `fwd_index` | index | required |  |
| `sys_index` | index | required |  |
| `grp_index` | index | required |  |

### `TFQ,<chn_index>,<frq>,<lcn>,<lout>` (set)

Effect: **setting**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `chn_index` | index | required |  |
| `frq` | int | optional | 8 digits, 1 GHz digit down to 100 Hz; 08510125 = 851.0125 MHz |
| `lcn` | string | optional | ignored for Motorola and EDACS SCAT |
| `lout` | string | optional |  |

Reply: `TFQ,OK`

## Notes

- BCD396T: LCN is ignored for Motorola and EDACS SCAT.
- BCD396T category: Scan Settings; program mode only
- Family rule: an index is a handle into the memory chain, 1 to about 7600, handed out by the radio; -1 means none, no more, or out of memory depending on the command.
- Family rule: frequencies are 8 digits with no decimal point, from the 1 GHz digit to the 100 Hz digit (08510125 = 851.0125 MHz).
- Family rule: one command at a time; wait for the reply before sending the next.
- Family rule (BCD396T pp. 7-8): bare ERR means a command format or value error; NG means the command exists but is not allowed in the current state; FER and ORER are framing and overrun errors on the link. The per-command pages omit these.
- Family rule for set forms: an empty field leaves that parameter unchanged, and the whole set is aborted if any field has a format error.
- Program mode only: enter with PRG, leave with EPG. In program mode the BCD396T shows 'Remote Mode' / 'Keypad Lock' and only the POWER and Function keys work.
- Lineage only: the SDS line does not answer this command (see models); recorded for the family's design, not as a target.

## Sources

- BCD396T p.23
- RESEARCH sources/bcd396t.json
- RESEARCH legacy/bcd396t.md (digest of the BCD396T spec: general rules, program mode, value tables)
