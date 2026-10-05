# `CNT` — Get/Set LCD Contrast Settings

Get/Set LCD Contrast Settings.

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

### `CNT` (get)

Effect: **read-only**. Requires: program-mode

Reply: `CNT,<contrast>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `contrast` | int 1–15 | required |  |

## Notes

- BCD396T: 1-15. Only the get form is printed.
- BCD396T category: LCD Contrast Setting; program mode only
- Only the get form is printed in the spec, although the title says Get/Set.
- Family rule: one command at a time; wait for the reply before sending the next.
- Family rule (BCD396T pp. 7-8): bare ERR means a command format or value error; NG means the command exists but is not allowed in the current state; FER and ORER are framing and overrun errors on the link. The per-command pages omit these.
- Program mode only: enter with PRG, leave with EPG. In program mode the BCD396T shows 'Remote Mode' / 'Keypad Lock' and only the POWER and Function keys work.
- Lineage only: the SDS line does not answer this command (see models); recorded for the family's design, not as a target.
- The scanner-manager wiki lists it among the SDS100's vestigial mnemonics that answer ERR (MAIN 1.26.01).

## Sources

- BCD396T p.35
- RESEARCH sources/bcd396t.json
- RESEARCH legacy/bcd396t.md (digest of the BCD396T spec: general rules, program mode, value tables)
- WEB github/disturbedkh_scanner-manager_wiki/RE-Serial-Protocol.md (scanner-manager wiki (fetched 2026-10-04; SDS100 MAIN 1.26.01, SUB 1.03.15))
