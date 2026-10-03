# `SCO` — Get/Set Search/Close Call Settings

Get/Set Search/Close Call Settings.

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

### `SCO` (get)

Effect: **read-only**. Requires: program-mode

Reply: `SCO,<stp>,<mod>,<att>,<dly>,<skp>,<code_srch>,<bsc>,<rep>,<apco>,<threshold>,<max_store>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `stp` | enum {AUTO, 500, 625, 750, 833, 1000, 1250, 1500, 2000, 2500, 5000, 10000} | required | search step in 10 Hz units: 500 = 5 kHz ... 10000 = 100 kHz |
| `mod` | enum {AUTO, AM, FM, NFM, WFM} | required |  |
| `att` | string | required |  |
| `dly` | string | required |  |
| `skp` | string | required |  |
| `code_srch` | string | required |  |
| `bsc` | flags ×16 | required | broadcast screen bitmap, from the left: Pager, FM, UHF TV, VHF TV, NOAA WX, AM (always 0 on the BCD396T), Band 1 to Band 10 |
| `rep` | string | required |  |
| `apco` | enum {AUTO, MAN, DFLT} | required |  |
| `threshold` | int 0–63 | required |  |
| `max_store` | int 1–256 | required |  |

### `SCO,<stp>,<mod>,<att>,<dly>,<skp>,<code_srch>,<bsc>,<rep>,<apco>,<threshold>,<max_store>` (set)

Effect: **setting**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `stp` | enum {AUTO, 500, 625, 750, 833, 1000, 1250, 1500, 2000, 2500, 5000, 10000} | optional | search step in 10 Hz units: 500 = 5 kHz ... 10000 = 100 kHz |
| `mod` | enum {AUTO, AM, FM, NFM, WFM} | optional |  |
| `att` | string | optional |  |
| `dly` | string | optional |  |
| `skp` | string | optional |  |
| `code_srch` | string | optional |  |
| `bsc` | flags ×16 | optional | broadcast screen bitmap, from the left: Pager, FM, UHF TV, VHF TV, NOAA WX, AM (always 0 on the BCD396T), Band 1 to Band 10 |
| `rep` | string | optional |  |
| `apco` | enum {AUTO, MAN, DFLT} | optional |  |
| `threshold` | int 0–63 | optional |  |
| `max_store` | int 1–256 | optional |  |

Reply: `SCO,OK`

## Notes

- BCD396T: MAX_STORE 1-256. BSC is a 16-digit broadcast-screen bitmap.
- BCD396T category: Search / Close Call Settings; program mode only
- Family rule: one command at a time; wait for the reply before sending the next.
- Family rule (BCD396T pp. 7-8): bare ERR means a command format or value error; NG means the command exists but is not allowed in the current state; FER and ORER are framing and overrun errors on the link. The per-command pages omit these.
- Family rule for set forms: an empty field leaves that parameter unchanged, and the whole set is aborted if any field has a format error.
- Program mode only: enter with PRG, leave with EPG. In program mode the BCD396T shows 'Remote Mode' / 'Keypad Lock' and only the POWER and Function keys work.
- Lineage only: the SDS line does not answer this command (see models); recorded for the family's design, not as a target.

## Sources

- BCD396T p.28
- RESEARCH sources/bcd396t.json
- RESEARCH legacy/bcd396t.md (digest of the BCD396T spec: general rules, program mode, value tables)
