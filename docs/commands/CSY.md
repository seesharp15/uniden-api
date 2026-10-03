# `CSY` — Create System

Create System.

| | |
|---|---|
| Protocol | bcd396t |
| Status | legacy |
| Confidence | documented |
| Documented in | BCD396T 7.13 |
| Effect (worst form) | destructive |
| Reply classes seen | `ERR`, `NG`, `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | × absent | 1.23.15 | bare ERR to the one- and two-field forms in the 2026-09-28 walk |

## Forms

### `CSY,<sys_type>` (create)

Effect: **destructive**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `sys_type` | enum {CNV, M82S, M82P, M92, MV2, MU2, M81S, M81P, MP25, EDN, EDW, EDS, LTR} | required | CNV conventional; M82S/M82P 800 Type II standard/splinter; M92 900 Type II; MV2/MU2 VHF/UHF Type II; M81S/M81P 800 Type I; MP25 Motorola P25; EDN/EDW/EDS EDACS narrow/wide/SCAT; LTR |

Reply: `CSY,<sys_index>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `sys_index` | index | required | the new system's index; -1 when out of memory |

- Allocates a memory block.

## Notes

- BCD396T: SYS_TYPE CNV, M82S, M82P, M92, MV2, MU2, M81S, M81P, MP25, EDN, EDW, EDS, LTR. Returns -1 when out of memory.
- BCD396T category: Scan Settings; program mode only
- Family rule: an index is a handle into the memory chain, 1 to about 7600, handed out by the radio; -1 means none, no more, or out of memory depending on the command.
- Family rule: one command at a time; wait for the reply before sending the next.
- Family rule (BCD396T pp. 7-8): bare ERR means a command format or value error; NG means the command exists but is not allowed in the current state; FER and ORER are framing and overrun errors on the link. The per-command pages omit these.
- Program mode only: enter with PRG, leave with EPG. In program mode the BCD396T shows 'Remote Mode' / 'Keypad Lock' and only the POWER and Function keys work.
- Lineage only: the SDS line does not answer this command (see models); recorded for the family's design, not as a target.

## Sources

- BCD396T p.19
- RESEARCH sources/bcd396t.json
- RESEARCH legacy/bcd396t.md (digest of the BCD396T spec: general rules, program mode, value tables)
