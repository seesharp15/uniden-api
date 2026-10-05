# `CSP` — Get/Set Custom Search Settings

Get/Set Custom Search Settings.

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

### `CSP,<srch_index>` (get)

Effect: **read-only**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `srch_index` | int 1–10 | required | custom search range 1-10 |

Reply: `CSP,<name>,<limit_l>,<limit_h>,<stp>,<mod>,<att>,<dly>,<skp>,<hld>,<lout>,<c_ch>,<apco>,<threshold>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `name` | text | required | all spaces restores the default |
| `limit_l` | int | required |  |
| `limit_h` | int | required |  |
| `stp` | enum {AUTO, 500, 625, 750, 833, 1000, 1250, 1500, 2000, 2500, 5000, 10000} | required | search step in 10 Hz units: 500 = 5 kHz ... 10000 = 100 kHz |
| `mod` | enum {AUTO, AM, FM, NFM, WFM} | required |  |
| `att` | string | required |  |
| `dly` | string | required |  |
| `skp` | string | required |  |
| `hld` | string | required |  |
| `lout` | string | required |  |
| `c_ch` | string | required | control-channel only |
| `apco` | enum {AUTO, MAN, DFLT} | required |  |
| `threshold` | int 0–63 | required |  |

### `CSP,<srch_index>,<name>,<limit_l>,<limit_h>,<stp>,<mod>,<att>,<dly>,<skp>,<hld>,<lout>,<c_ch>,<apco>,<threshold>` (set)

Effect: **setting**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `srch_index` | int 1–10 | required | custom search range 1-10 |
| `name` | text | optional | all spaces restores the default |
| `limit_l` | int | optional |  |
| `limit_h` | int | optional |  |
| `stp` | enum {AUTO, 500, 625, 750, 833, 1000, 1250, 1500, 2000, 2500, 5000, 10000} | optional | search step in 10 Hz units: 500 = 5 kHz ... 10000 = 100 kHz |
| `mod` | enum {AUTO, AM, FM, NFM, WFM} | optional |  |
| `att` | string | optional |  |
| `dly` | string | optional |  |
| `skp` | string | optional |  |
| `hld` | string | optional |  |
| `lout` | string | optional |  |
| `c_ch` | string | optional | control-channel only |
| `apco` | enum {AUTO, MAN, DFLT} | optional |  |
| `threshold` | int 0–63 | optional |  |

Reply: `CSP,OK`

## Notes

- BCD396T category: Custom Search Settings; program mode only
- Family rule: a name set to all spaces reverts to its default.
- Family rule: frequencies are 8 digits with no decimal point, from the 1 GHz digit to the 100 Hz digit (08510125 = 851.0125 MHz).
- Family rule: one command at a time; wait for the reply before sending the next.
- Family rule (BCD396T pp. 7-8): bare ERR means a command format or value error; NG means the command exists but is not allowed in the current state; FER and ORER are framing and overrun errors on the link. The per-command pages omit these.
- Family rule for set forms: an empty field leaves that parameter unchanged, and the whole set is aborted if any field has a format error.
- Program mode only: enter with PRG, leave with EPG. In program mode the BCD396T shows 'Remote Mode' / 'Keypad Lock' and only the POWER and Function keys work.
- Lineage only: the SDS line does not answer this command (see models); recorded for the family's design, not as a target.
- The scanner-manager wiki lists it among the SDS100's vestigial mnemonics that answer ERR (MAIN 1.26.01).

## Sources

- BCD396T p.32
- RESEARCH sources/bcd396t.json
- RESEARCH legacy/bcd396t.md (digest of the BCD396T spec: general rules, program mode, value tables)
- WEB github/disturbedkh_scanner-manager_wiki/RE-Serial-Protocol.md (scanner-manager wiki (fetched 2026-10-04; SDS100 MAIN 1.26.01, SUB 1.03.15))
