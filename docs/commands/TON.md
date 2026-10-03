# `TON` — Get/Set Tone-Out Settings

Get/Set Tone-Out Settings.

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

### `TON,[INDEX]` (form1)

Effect: **reversible**. Requires: program-mode

Reply: `TON,[INDEX],[NAME],...,[GAP]`

### `TON,[INDEX],[NAME],[FRQ],[MOD],[ATT],[DLY],[ALT],[ALTL],[TONE_A],[DUR_A],[TONE_B],[DUR_B],[GAP]` (form2)

Effect: **reversible**. Requires: program-mode

Reply: `TON,OK`

## Notes

- BCD396T: Tones in 0.1 Hz (10000 = 1000.0 Hz); durations and gap in ms. The get form is printed without its comma (TON[INDEX]), likely a typo.
- BCD396T category: Tone-Out Settings; program mode only

## Sources

- BCD396T p.34
