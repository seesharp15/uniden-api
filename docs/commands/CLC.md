# `CLC` — Get/Set Close Call Settings

Get/Set Close Call Settings.

| | |
|---|---|
| Protocol | bcd396t |
| Status | legacy (seed record, not yet reviewed) |
| Confidence | documented |
| Documented in | BCD396T 7.13 |
| Effect (worst form) | reversible |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | × absent | 1.23.15 | bare ERR to the one- and two-field forms in the 2026-09-28 walk |

## Forms

### `CLC` (get)

Effect: **read-only**. Requires: program-mode

Reply: `CLC,[CC_MODE],...,[CC_BAND]`

### `CLC,[CC_MODE],[CC_OVERRIDE],[ALTM],[ALTB],[ALTL],[ALTP],[CC_BAND]` (form2)

Effect: **reversible**. Requires: program-mode

Reply: `CLC,OK`

## Notes

- BCD396T: ALTM N/B/L/A; ALTP 3/5/10/15/30/45/60/INF s; CC_BAND 7 bits VHF LOW1, LOW2, AIR, VHF HIGH1, HIGH2, UHF, 800+.
- BCD396T category: Search / Close Call Settings; program mode only

## Sources

- BCD396T p.31
