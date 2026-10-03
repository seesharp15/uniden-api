# `CIN` — Get/Set Channel Info

Get/Set Channel Info.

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

### `CIN,<index>` (get)

Effect: **read-only**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `index` | index | required |  |

Reply: `CIN,<name>,<frq>,<mod>,<ctcss_dcs>,<tlock>,<lout>,<pri>,<att>,<alt>,<altl>,<rev_index>,<fwd_index>,<sys_index>,<grp_index>,`

| Field | Shape | | Meaning |
|---|---|---|---|
| `name` | text | required | all spaces restores the default |
| `frq` | int | required | 8 digits, 1 GHz digit down to 100 Hz; 08510125 = 851.0125 MHz |
| `mod` | enum {AUTO, AM, FM, NFM, WFM} | required |  |
| `ctcss_dcs` | int 0–231 | required | 0 none, 127 search, 64-113 the CTCSS tones from 67.0 to 254.1 Hz, 128-231 the DCS codes from 023 to 754 |
| `tlock` | string | required |  |
| `lout` | string | required |  |
| `pri` | string | required |  |
| `att` | string | required |  |
| `alt` | int 0–9 | required | 0 off, or alert tone 1-9 |
| `altl` | int 0–15 | required | 0 auto, or alert level 1-15 |
| `rev_index` | index | required |  |
| `fwd_index` | index | required |  |
| `sys_index` | index | required |  |
| `grp_index` | index | required |  |

### `CIN,<index>,<name>,<frq>,<mod>,<ctcss_dcs>,<tlock>,<lout>,<pri>,<att>,<alt>,<altl>` (set)

Effect: **setting**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `index` | index | required |  |
| `name` | text | optional | all spaces restores the default |
| `frq` | int | optional | 8 digits, 1 GHz digit down to 100 Hz; 08510125 = 851.0125 MHz |
| `mod` | enum {AUTO, AM, FM, NFM, WFM} | optional |  |
| `ctcss_dcs` | int 0–231 | optional | 0 none, 127 search, 64-113 the CTCSS tones from 67.0 to 254.1 Hz, 128-231 the DCS codes from 023 to 754 |
| `tlock` | string | optional |  |
| `lout` | string | optional |  |
| `pri` | string | optional |  |
| `att` | string | optional |  |
| `alt` | int 0–9 | optional | 0 off, or alert tone 1-9 |
| `altl` | int 0–15 | optional | 0 auto, or alert level 1-15 |

Reply: `CIN,OK`

## Notes

- BCD396T: MOD AUTO/AM/FM/NFM/WFM; ALT 0 off or tone 1-9; ALTL 0 auto or 1-15.
- BCD396T category: Scan Settings; program mode only
- Family rule: an index is a handle into the memory chain, 1 to about 7600, handed out by the radio; -1 means none, no more, or out of memory depending on the command.
- Family rule: a name set to all spaces reverts to its default.
- Family rule: frequencies are 8 digits with no decimal point, from the 1 GHz digit to the 100 Hz digit (08510125 = 851.0125 MHz).
- Family rule: one command at a time; wait for the reply before sending the next.
- Family rule (BCD396T pp. 7-8): bare ERR means a command format or value error; NG means the command exists but is not allowed in the current state; FER and ORER are framing and overrun errors on the link. The per-command pages omit these.
- Family rule for set forms: an empty field leaves that parameter unchanged, and the whole set is aborted if any field has a format error.
- Program mode only: enter with PRG, leave with EPG. In program mode the BCD396T shows 'Remote Mode' / 'Keypad Lock' and only the POWER and Function keys work.
- Lineage only: the SDS line does not answer this command (see models); recorded for the family's design, not as a target.

## Sources

- BCD396T p.25
- RESEARCH sources/bcd396t.json
- RESEARCH legacy/bcd396t.md (digest of the BCD396T spec: general rules, program mode, value tables)
