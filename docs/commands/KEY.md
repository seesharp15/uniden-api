# `KEY` — Press a front-panel key

Presses a front-panel key or turns the knob, as if by hand.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | documented |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05, BCD396T 7.13 |
| Effect (worst form) | reversible |
| Reply classes seen | `CMD,OK` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 |  |
| SDS150 | ◐ documented |  |  |
| SDS200 | ◐ documented |  |  |
| BCD436HP | ◐ documented |  | X36 1.05 |
| BCD536HP | ◐ documented |  | X36 1.05 |

## Forms

### `KEY,<code>,<mode>` (main)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `code` | string | required |  |
| `mode` | enum {} | required | seed: fill the value set |

Reply: `KEY,OK`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Notes

- RC2 docs: P is demonstrated for a normal press. The full KEY_MODE enumeration is missing. See keys-services.md.
- BCD396T: KEY_MODE P press, L long press, H hold u… (217 characters; display dump reduced to its shape)
- pitfalls: `KEY,OK` is returned for codes with no key on the model (R, T on SDS100/SDS150) and nothing happens
- pitfalls: In program mode (PRG) the keypad is locked: `KEY,M,P` → OK and nothing happens (SDS150)
- pitfalls: Releasing a department hold with `KEY,B,P` left `Hold="On"` (issue #25)
- pitfalls: Quick-key toggles made on the radio send nothing over serial; poll FQK/SQK/DQK
- interactions: Observed: `KEY,F,H` and `KEY,F,R` → `KEY,OK`; Func expires after 4 s; GSI `F` is absent in a menu; `<`/`>` flip GSI `Dir` about 0.4 s later
- interactions: Observed: `KEY,Y` (Replay) → Mode 'Audio Replay', ReplayMode INNER_REC
- interactions: Uniden's remote head sends `KEY,<code>,P` for clicks on the virtual display
- interactions: Key sequences have press, double-press, hold and Func-prefixed forms, and a 3 s Func window
- firmware: V0.01, V1.02, V2.00 (shaded as changed in V2.00 with identical text)
- BCD396T category: Remote Control

## Sources

- RC2 p.4
- RC2 p.25
- RC2 p.37
- X36 p.3 (command list)
- BCD396T p.10
- RC2 p.4
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#KEY)
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- WEB github/readmes/albeebe_radiocli_research_oddities.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB uniden-info/RH-536HP_mkII_code_src/RH-536HP_mkII_code_v0_02_12/RH-x36HP/PopupScreenForm.cs
- MARKS SDS_100_200#keypad
