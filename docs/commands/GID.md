# `GID` — Get Current Talkgroup ID Status

Get Current Talkgroup ID Status.

| | |
|---|---|
| Protocol | bcd396t |
| Status | legacy |
| Confidence | documented |
| Documented in | BCD396T 7.13 |
| Effect (worst form) | read-only |
| Reply classes seen | `ERR`, `NG`, `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | × absent | 1.23.15 | bare ERR to the one- and two-field forms in the 2026-09-28 walk; ERR on 1.26.01 (scanner-manager wiki) |

## Forms

### `GID` (get)

Effect: **read-only**

Reply: `GID,<sys_type>,<tgid>,<id_srch_mode>,<name1>,<name2>,<name3>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `sys_type` | string | required | system type code; see CSY for the codes |
| `tgid` | string | required | format depends on the trunking system type |
| `id_srch_mode` | enum {0, 1} | required | 0 ID scan, 1 ID search |
| `name1` | text | required | system alpha tag |
| `name2` | text | required | group alpha tag |
| `name3` | text | required | TGID alpha tag |

Reply: `GID,,,,,,`

## Notes

- BCD396T: ID_SRCH_MODE 0 ID scan, 1 ID search. NAME1-3 are system, group and TGID alpha tags. After one read it returns ,,,,, until the next reception; also ,,,,, when no TGID is displayed.
- BCD396T category: Remote Control
- TGID format depends on the trunking system type (an appendix not in the PDF).
- Family rule: one command at a time; wait for the reply before sending the next.
- Family rule (BCD396T pp. 7-8): bare ERR means a command format or value error; NG means the command exists but is not allowed in the current state; FER and ORER are framing and overrun errors on the link. The per-command pages omit these.
- Lineage only: the SDS line does not answer this command (see models); recorded for the family's design, not as a target.
- The scanner-manager wiki lists it among the SDS100's vestigial mnemonics that answer ERR (MAIN 1.26.01).

## Sources

- BCD396T p.10
- RESEARCH sources/bcd396t.json
- RESEARCH legacy/bcd396t.md (digest of the BCD396T spec: general rules, program mode, value tables)
- WEB github/disturbedkh_scanner-manager_wiki/RE-Serial-Protocol.md (scanner-manager wiki (fetched 2026-10-04; SDS100 MAIN 1.26.01, SUB 1.03.15))
