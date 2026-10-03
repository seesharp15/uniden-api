# `TRN` — Get/Set Trunk Info

Get/Set Trunk Info.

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

### `TRN,<index>` (get)

Effect: **read-only**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `index` | index | required |  |

Reply: `TRN,<id_search>,<s_bit>,<end_code>,<afs>,<i_call>,<c_ch>,<emg>,<emgl>,<fmap>,<ctm_fmap>,<base1>,<step1>,<offset1>,<base2>,<step2>,<offset2>,<base3>,<step3>,<offset3>,<mfid>,<tgid_grp_head>,<tgid_grp_tail>,<id_lout_grp_head>,<id_lout_grp_tail>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `id_search` | string | required |  |
| `s_bit` | string | required | Motorola status bit |
| `end_code` | string | required | Motorola end code |
| `afs` | string | required | EDACS decimal or AFS |
| `i_call` | string | required | I-call |
| `c_ch` | string | required | control-channel only |
| `emg` | int 0–9 | required | emergency alert |
| `emgl` | int 0–15 | required | emergency alert level |
| `fmap` | int 0–16 | required | fleet map: 0-15 preset, 16 custom |
| `ctm_fmap` | string | required | custom fleet map: 8 size codes 0-E |
| `base1` | string | required | band plan 1 base |
| `step1` | string | required |  |
| `offset1` | string | required |  |
| `base2` | string | required |  |
| `step2` | string | required |  |
| `offset2` | string | required |  |
| `base3` | string | required |  |
| `step3` | string | required |  |
| `offset3` | string | required |  |
| `mfid` | int 0–2 | required | P25 MFID |
| `tgid_grp_head` | index | required |  |
| `tgid_grp_tail` | index | required |  |
| `id_lout_grp_head` | index | required |  |
| `id_lout_grp_tail` | index | required |  |

### `TRN,<index>,<id_search>,<s_bit>,<end_code>,<afs>,<i_call>,<c_ch>,<emg>,<emgl>,<fmap>,<ctm_fmap>,<base1>,<step1>,<offset1>,<base2>,<step2>,<offset2>,<base3>,<step3>,<offset3>,<mfid>` (set)

Effect: **setting**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `index` | index | required |  |
| `id_search` | string | optional |  |
| `s_bit` | string | optional | Motorola status bit |
| `end_code` | string | optional | Motorola end code |
| `afs` | string | optional | EDACS decimal or AFS |
| `i_call` | string | optional | I-call |
| `c_ch` | string | optional | control-channel only |
| `emg` | int 0–9 | optional | emergency alert |
| `emgl` | int 0–15 | optional | emergency alert level |
| `fmap` | int 0–16 | optional | fleet map: 0-15 preset, 16 custom |
| `ctm_fmap` | string | optional | custom fleet map: 8 size codes 0-E |
| `base1` | string | optional | band plan 1 base |
| `step1` | string | optional |  |
| `offset1` | string | optional |  |
| `base2` | string | optional |  |
| `step2` | string | optional |  |
| `offset2` | string | optional |  |
| `base3` | string | optional |  |
| `step3` | string | optional |  |
| `offset3` | string | optional |  |
| `mfid` | int 0–2 | optional | P25 MFID |

Reply: `TRN,OK`

## Notes

- BCD396T: Motorola status bit and end code, EDACS … (215 characters; display dump reduced to its shape)
- BCD396T category: Scan Settings; program mode only
- Family rule: an index is a handle into the memory chain, 1 to about 7600, handed out by the radio; -1 means none, no more, or out of memory depending on the command.
- Family rule: one command at a time; wait for the reply before sending the next.
- Family rule (BCD396T pp. 7-8): bare ERR means a command format or value error; NG means the command exists but is not allowed in the current state; FER and ORER are framing and overrun errors on the link. The per-command pages omit these.
- Family rule for set forms: an empty field leaves that parameter unchanged, and the whole set is aborted if any field has a format error.
- Program mode only: enter with PRG, leave with EPG. In program mode the BCD396T shows 'Remote Mode' / 'Keypad Lock' and only the POWER and Function keys work.
- Lineage only: the SDS line does not answer this command (see models); recorded for the family's design, not as a target.

## Sources

- BCD396T p.21
- RESEARCH sources/bcd396t.json
- RESEARCH legacy/bcd396t.md (digest of the BCD396T spec: general rules, program mode, value tables)
