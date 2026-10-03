# `QSL` — Get/Set System Quick Lockout

Get/Set System Quick Lockout.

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

### `QSL` (get)

Effect: **read-only**. Requires: program-mode

Reply: `QSL,<page0>,<page1>,<page2>,<page3>,<page4>,<page5>,<page6>,<page7>,<page8>,<page9>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `page0` | flags ×10 | required | 10 digits, one per quick key: 0 unassigned, 1 on, 2 off |
| `page1` | flags ×10 | required | 10 digits, one per quick key: 0 unassigned, 1 on, 2 off |
| `page2` | flags ×10 | required | 10 digits, one per quick key: 0 unassigned, 1 on, 2 off |
| `page3` | flags ×10 | required | 10 digits, one per quick key: 0 unassigned, 1 on, 2 off |
| `page4` | flags ×10 | required | 10 digits, one per quick key: 0 unassigned, 1 on, 2 off |
| `page5` | flags ×10 | required | 10 digits, one per quick key: 0 unassigned, 1 on, 2 off |
| `page6` | flags ×10 | required | 10 digits, one per quick key: 0 unassigned, 1 on, 2 off |
| `page7` | flags ×10 | required | 10 digits, one per quick key: 0 unassigned, 1 on, 2 off |
| `page8` | flags ×10 | required | 10 digits, one per quick key: 0 unassigned, 1 on, 2 off |
| `page9` | flags ×10 | required | 10 digits, one per quick key: 0 unassigned, 1 on, 2 off |

### `QSL,<page0>,<page1>,<page2>,<page3>,<page4>,<page5>,<page6>,<page7>,<page8>,<page9>` (set)

Effect: **setting**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `page0` | flags ×10 | optional | 10 digits, one per quick key: 0 unassigned, 1 on, 2 off |
| `page1` | flags ×10 | optional | 10 digits, one per quick key: 0 unassigned, 1 on, 2 off |
| `page2` | flags ×10 | optional | 10 digits, one per quick key: 0 unassigned, 1 on, 2 off |
| `page3` | flags ×10 | optional | 10 digits, one per quick key: 0 unassigned, 1 on, 2 off |
| `page4` | flags ×10 | optional | 10 digits, one per quick key: 0 unassigned, 1 on, 2 off |
| `page5` | flags ×10 | optional | 10 digits, one per quick key: 0 unassigned, 1 on, 2 off |
| `page6` | flags ×10 | optional | 10 digits, one per quick key: 0 unassigned, 1 on, 2 off |
| `page7` | flags ×10 | optional | 10 digits, one per quick key: 0 unassigned, 1 on, 2 off |
| `page8` | flags ×10 | optional | 10 digits, one per quick key: 0 unassigned, 1 on, 2 off |
| `page9` | flags ×10 | optional | 10 digits, one per quick key: 0 unassigned, 1 on, 2 off |

Reply: `QSL,OK`

- A key with no system cannot be toggled.

## Notes

- BCD396T: Each page is 10 digits for 10 quick keys: 0 unassigned, 1 on, 2 off. Cannot toggle a key with no system. SDS-era equivalent is FQK/SQK.
- BCD396T category: Scan Settings; program mode only
- SDS-era equivalent: FQK / SQK.
- Family rule: one command at a time; wait for the reply before sending the next.
- Family rule (BCD396T pp. 7-8): bare ERR means a command format or value error; NG means the command exists but is not allowed in the current state; FER and ORER are framing and overrun errors on the link. The per-command pages omit these.
- Family rule for set forms: an empty field leaves that parameter unchanged, and the whole set is aborted if any field has a format error.
- Program mode only: enter with PRG, leave with EPG. In program mode the BCD396T shows 'Remote Mode' / 'Keypad Lock' and only the POWER and Function keys work.
- Lineage only: the SDS line does not answer this command (see models); recorded for the family's design, not as a target.

## Sources

- BCD396T p.18
- RESEARCH sources/bcd396t.json
- RESEARCH legacy/bcd396t.md (digest of the BCD396T spec: general rules, program mode, value tables)
