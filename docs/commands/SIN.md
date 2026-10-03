# `SIN` — Get/Set System Info

Get/Set System Info.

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

### `SIN,<index>` (get)

Effect: **read-only**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `index` | index | required |  |

Reply: `SIN,<sys_type>,<name>,<quick_key>,<hld>,<lout>,<dly>,<skp>,<mod>,<att>,<apco>,<threshold>,<rev_index>,<fwd_index>,<chn_grp_head>,<chn_grp_tail>,<seq_no>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `sys_type` | string | required | see CSY for the codes |
| `name` | text | required | all spaces restores the default |
| `quick_key` | string | required | 1-100, or . for none |
| `hld` | int 0–255 | required |  |
| `lout` | string | required |  |
| `dly` | string | required |  |
| `skp` | string | required |  |
| `mod` | enum {AUTO, AM, FM, NFM, WFM} | required |  |
| `att` | string | required |  |
| `apco` | enum {AUTO, MAN, DFLT} | required |  |
| `threshold` | int 0–63 | required |  |
| `rev_index` | index | required |  |
| `fwd_index` | index | required |  |
| `chn_grp_head` | index | required |  |
| `chn_grp_tail` | index | required |  |
| `seq_no` | int 1–400 | required |  |

### `SIN,<index>,<name>,<quick_key>,<hld>,<lout>,<dly>,<skp>,<mod>,<att>,<apco>,<threshold>` (set)

Effect: **setting**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `index` | index | required |  |
| `name` | text | optional | all spaces restores the default |
| `quick_key` | string | optional | 1-100, or . for none |
| `hld` | int 0–255 | optional |  |
| `lout` | string | optional |  |
| `dly` | string | optional |  |
| `skp` | string | optional |  |
| `mod` | enum {AUTO, AM, FM, NFM, WFM} | optional |  |
| `att` | string | optional |  |
| `apco` | enum {AUTO, MAN, DFLT} | optional |  |
| `threshold` | int 0–63 | optional |  |

Reply: `SIN,OK`

- Fields that do not apply to the system type are ignored.

## Notes

- BCD396T: QUICK_KEY 1-100 or . for none; HLD 0-255; APCO AUTO/MAN/DFLT; THRESHOLD 0-63; SEQ_NO 1-400. Fields that do not apply to the system type are returned empty and ignored on set.
- BCD396T category: Scan Settings; program mode only
- Family rule: an index is a handle into the memory chain, 1 to about 7600, handed out by the radio; -1 means none, no more, or out of memory depending on the command.
- Family rule: a name set to all spaces reverts to its default.
- Family rule: one command at a time; wait for the reply before sending the next.
- Family rule (BCD396T pp. 7-8): bare ERR means a command format or value error; NG means the command exists but is not allowed in the current state; FER and ORER are framing and overrun errors on the link. The per-command pages omit these.
- Family rule for set forms: an empty field leaves that parameter unchanged, and the whole set is aborted if any field has a format error.
- Program mode only: enter with PRG, leave with EPG. In program mode the BCD396T shows 'Remote Mode' / 'Keypad Lock' and only the POWER and Function keys work.
- Lineage only: the SDS line does not answer this command (see models); recorded for the family's design, not as a target.

## Sources

- BCD396T p.20
- RESEARCH sources/bcd396t.json
- RESEARCH legacy/bcd396t.md (digest of the BCD396T spec: general rules, program mode, value tables)
