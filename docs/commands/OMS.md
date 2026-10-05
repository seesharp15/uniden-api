# `OMS` — Get/Set Opening Message

Get/Set Opening Message.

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

### `OMS` (get)

Effect: **read-only**. Requires: program-mode

Reply: `OMS,<l1>,<l2>,<l3>,<l4>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `l1` | text | required | all spaces restores the default |
| `l2` | text | required | all spaces restores the default |
| `l3` | text | required | all spaces restores the default |
| `l4` | text | required | all spaces restores the default |

### `OMS,<l1>,<l2>,<l3>,<l4>` (set)

Effect: **setting**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `l1` | text | optional | all spaces restores the default |
| `l2` | text | optional | all spaces restores the default |
| `l3` | text | optional | all spaces restores the default |
| `l4` | text | optional | all spaces restores the default |

Reply: `OMS,OK`

## Notes

- BCD396T: Lines max 16 chars; all spaces restores the default message.
- BCD396T category: System Setting; program mode only
- Family rule: a name set to all spaces reverts to its default.
- Family rule: one command at a time; wait for the reply before sending the next.
- Family rule (BCD396T pp. 7-8): bare ERR means a command format or value error; NG means the command exists but is not allowed in the current state; FER and ORER are framing and overrun errors on the link. The per-command pages omit these.
- Family rule for set forms: an empty field leaves that parameter unchanged, and the whole set is aborted if any field has a format error.
- Program mode only: enter with PRG, leave with EPG. In program mode the BCD396T shows 'Remote Mode' / 'Keypad Lock' and only the POWER and Function keys work.
- Lineage only: the SDS line does not answer this command (see models); recorded for the family's design, not as a target.
- The scanner-manager wiki lists it among the SDS100's vestigial mnemonics that answer ERR (MAIN 1.26.01).

## Sources

- BCD396T p.17
- RESEARCH sources/bcd396t.json
- RESEARCH legacy/bcd396t.md (digest of the BCD396T spec: general rules, program mode, value tables)
- WEB github/disturbedkh_scanner-manager_wiki/RE-Serial-Protocol.md (scanner-manager wiki (fetched 2026-10-04; SDS100 MAIN 1.26.01, SUB 1.03.15))
