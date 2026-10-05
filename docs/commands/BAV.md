# `BAV` — Get Battery Voltage

Get Battery Voltage.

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

### `BAV` (get)

Effect: **read-only**

Reply: `BAV,<ad>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `ad` | int 0–1023 | required | volts = 3.2 x ad x 2 / 1023 |

## Notes

- BCD396T: A/D 0-1023; volts = 3.2 x #### x 2 / 1023. Marked as a test-mode command.
- BCD396T category: Test
- Marked as a test-mode command in the spec.
- Family rule: one command at a time; wait for the reply before sending the next.
- Family rule (BCD396T pp. 7-8): bare ERR means a command format or value error; NG means the command exists but is not allowed in the current state; FER and ORER are framing and overrun errors on the link. The per-command pages omit these.
- Lineage only: the SDS line does not answer this command (see models); recorded for the family's design, not as a target.
- The scanner-manager wiki lists it among the SDS100's vestigial mnemonics that answer ERR (MAIN 1.26.01).

## Sources

- BCD396T p.36
- RESEARCH sources/bcd396t.json
- RESEARCH legacy/bcd396t.md (digest of the BCD396T spec: general rules, program mode, value tables)
- WEB github/disturbedkh_scanner-manager_wiki/RE-Serial-Protocol.md (scanner-manager wiki (fetched 2026-10-04; SDS100 MAIN 1.26.01, SUB 1.03.15))
