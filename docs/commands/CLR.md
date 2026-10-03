# `CLR` — Clear All Memory

Clear All Memory.

| | |
|---|---|
| Protocol | bcd396t |
| Status | legacy |
| Confidence | documented |
| Documented in | BCD396T 7.13 |
| Effect (worst form) | destructive |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply classes seen | `CMD,OK`, `ERR`, `NG` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | × absent | 1.23.15 | bare ERR to the one- and two-field forms in the 2026-09-28 walk |

## Forms

### `CLR` (clear)

Effect: **destructive**. Requires: program-mode

Reply: `CLR,OK`

- Resets all memory to factory settings except the PC baud rate; about 10 s to execute.

## Notes

- BCD396T: Resets all memory to factory settings except the PC baud rate. About 10 s to execute. Destructive.
- BCD396T category: System Setting; program mode only
- Do not send without a backup.
- Family rule: one command at a time; wait for the reply before sending the next.
- Family rule (BCD396T pp. 7-8): bare ERR means a command format or value error; NG means the command exists but is not allowed in the current state; FER and ORER are framing and overrun errors on the link. The per-command pages omit these.
- Program mode only: enter with PRG, leave with EPG. In program mode the BCD396T shows 'Remote Mode' / 'Keypad Lock' and only the POWER and Function keys work.
- Lineage only: the SDS line does not answer this command (see models); recorded for the family's design, not as a target.

## Sources

- BCD396T p.16
- RESEARCH sources/bcd396t.json
- RESEARCH legacy/bcd396t.md (digest of the BCD396T spec: general rules, program mode, value tables)
