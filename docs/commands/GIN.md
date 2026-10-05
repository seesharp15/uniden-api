# `GIN` — Get/Set Group Info

Get/Set Group Info.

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
| SDS100 | × absent | 1.23.15 | bare ERR to the one- and two-field forms in the 2026-09-28 walk; ERR on 1.26.01 (scanner-manager wiki) |

## Forms

### `GIN,<grp_index>` (get)

Effect: **read-only**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `grp_index` | index | required |  |

Reply: `GIN,<grp_type>,<name>,<quick_key>,<lout>,<rev_index>,<fwd_index>,<sys_index>,<chn_head>,<chn_tail>,<seq_no>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `grp_type` | enum {C, T} | required | C channel group, T TGID group |
| `name` | text | required | all spaces restores the default |
| `quick_key` | string | required | 1-9, 0 for 10, . for none |
| `lout` | string | required |  |
| `rev_index` | index | required |  |
| `fwd_index` | index | required |  |
| `sys_index` | index | required |  |
| `chn_head` | index | required |  |
| `chn_tail` | index | required |  |
| `seq_no` | int 1–400 | required |  |

### `GIN,<grp_index>,<name>,<quick_key>,<lout>` (set)

Effect: **setting**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `grp_index` | index | required |  |
| `name` | text | optional | all spaces restores the default |
| `quick_key` | string | optional | 1-9, 0 for 10, . for none |
| `lout` | string | optional |  |

Reply: `GIN,OK`

## Notes

- BCD396T: GRP_TYPE C channel or T TGID; QUICK_KEY 1-9, 0 for 10, . for none.
- BCD396T category: Scan Settings; program mode only
- Family rule: an index is a handle into the memory chain, 1 to about 7600, handed out by the radio; -1 means none, no more, or out of memory depending on the command.
- Family rule: a name set to all spaces reverts to its default.
- Family rule: one command at a time; wait for the reply before sending the next.
- Family rule (BCD396T pp. 7-8): bare ERR means a command format or value error; NG means the command exists but is not allowed in the current state; FER and ORER are framing and overrun errors on the link. The per-command pages omit these.
- Family rule for set forms: an empty field leaves that parameter unchanged, and the whole set is aborted if any field has a format error.
- Program mode only: enter with PRG, leave with EPG. In program mode the BCD396T shows 'Remote Mode' / 'Keypad Lock' and only the POWER and Function keys work.
- Lineage only: the SDS line does not answer this command (see models); recorded for the family's design, not as a target.
- The scanner-manager wiki lists it among the SDS100's vestigial mnemonics that answer ERR (MAIN 1.26.01).

## Sources

- BCD396T p.24
- RESEARCH sources/bcd396t.json
- RESEARCH legacy/bcd396t.md (digest of the BCD396T spec: general rules, program mode, value tables)
- WEB github/disturbedkh_scanner-manager_wiki/RE-Serial-Protocol.md (scanner-manager wiki (fetched 2026-10-04; SDS100 MAIN 1.26.01, SUB 1.03.15))
