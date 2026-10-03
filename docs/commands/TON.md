# `TON` — Get/Set Tone-Out Settings

Get/Set Tone-Out Settings.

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

### `TON,<index>` (get)

Effect: **read-only**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `index` | int 1–10 | required | tone-out slot 1-10 |

Reply: `TON,<index>,<name>,<frq>,<mod>,<att>,<dly>,<alt>,<altl>,<tone_a>,<dur_a>,<tone_b>,<dur_b>,<gap>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `index` | int 1–10 | required | tone-out slot 1-10 |
| `name` | text | required | all spaces restores the default |
| `frq` | int | required | 8 digits, 1 GHz digit down to 100 Hz; 08510125 = 851.0125 MHz |
| `mod` | enum {AUTO, AM, FM, NFM, WFM} | required |  |
| `att` | string | required |  |
| `dly` | string | required |  |
| `alt` | int 0–9 | required | 0 off, or alert tone 1-9 |
| `altl` | int 0–15 | required | 0 auto, or alert level 1-15 |
| `tone_a` | int | required | 10000 = 1000.0 Hz |
| `dur_a` | int | required |  |
| `tone_b` | int | required |  |
| `dur_b` | int | required |  |
| `gap` | int | required |  |

- The spec prints the get form without its comma (TON[INDEX]), likely a typo.

### `TON,<index>,<name>,<frq>,<mod>,<att>,<dly>,<alt>,<altl>,<tone_a>,<dur_a>,<tone_b>,<dur_b>,<gap>` (set)

Effect: **setting**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `index` | int 1–10 | required | tone-out slot 1-10 |
| `name` | text | optional | all spaces restores the default |
| `frq` | int | optional | 8 digits, 1 GHz digit down to 100 Hz; 08510125 = 851.0125 MHz |
| `mod` | enum {AUTO, AM, FM, NFM, WFM} | optional |  |
| `att` | string | optional |  |
| `dly` | string | optional |  |
| `alt` | int 0–9 | optional | 0 off, or alert tone 1-9 |
| `altl` | int 0–15 | optional | 0 auto, or alert level 1-15 |
| `tone_a` | int | optional | 10000 = 1000.0 Hz |
| `dur_a` | int | optional |  |
| `tone_b` | int | optional |  |
| `dur_b` | int | optional |  |
| `gap` | int | optional |  |

Reply: `TON,OK`

## Notes

- BCD396T: Tones in 0.1 Hz (10000 = 1000.0 Hz); durations and gap in ms. The get form is printed without its comma (TON[INDEX]), likely a typo.
- BCD396T category: Tone-Out Settings; program mode only
- Family rule: a name set to all spaces reverts to its default.
- Family rule: frequencies are 8 digits with no decimal point, from the 1 GHz digit to the 100 Hz digit (08510125 = 851.0125 MHz).
- Family rule: one command at a time; wait for the reply before sending the next.
- Family rule (BCD396T pp. 7-8): bare ERR means a command format or value error; NG means the command exists but is not allowed in the current state; FER and ORER are framing and overrun errors on the link. The per-command pages omit these.
- Family rule for set forms: an empty field leaves that parameter unchanged, and the whole set is aborted if any field has a format error.
- Program mode only: enter with PRG, leave with EPG. In program mode the BCD396T shows 'Remote Mode' / 'Keypad Lock' and only the POWER and Function keys work.
- Lineage only: the SDS line does not answer this command (see models); recorded for the family's design, not as a target.

## Sources

- BCD396T p.34
- RESEARCH sources/bcd396t.json
- RESEARCH legacy/bcd396t.md (digest of the BCD396T spec: general rules, program mode, value tables)
