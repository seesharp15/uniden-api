# `STS` — Read display text and style

Returns the display as text lines with a per-character style string, plus nine trailing fields.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | documented |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05, BCD396T 7.13 |
| Effect (worst form) | read-only |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | 17 lines observed; each DSP_FORM bit predicted the field width exactly (24 large, 30 small) |
| SDS150 | ◐ documented |  |  |
| SDS200 | ◐ documented |  |  |
| BCD436HP | ◐ documented |  | X36 1.05 |
| BCD536HP | ◐ documented |  | X36 1.05 |

## Forms

### `STS` (main)

Effect: **read-only**

Reply: `STS,<form>,<text1>,<style1>,...,<textN>,<styleN>,<rsv1>,...,<rsv9>`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Notes

- RC2 docs: N is length of form (5-20 bits); bit 0 small font, 1 large. Text/style lines are fixed 24 or 30 characters. Space=normal, *=reverse, _=underline. Preserve spaces.
- BCD396T: DSP_FORM 4-8 digits, 1 large font. Lines… (249 characters; display dump reduced to its shape)
- pitfalls: A line of all spaces is sent empty; re-pad before indexing by column
- pitfalls: Browsers decoding 'latin1' use windows-1252 and mangle 0x80-0x9F
- interactions: Non-ASCII glyph codes are defined in a separate Font Data Specification; see serial.display-glyph-codes
- interactions: Example reserved values in V2.00: `0,1,0,0,,,0,OFF,3`; PST's tail starts with the same triplet
- interactions: Median 11.1 ms, max 62.8 ms over 20 reads
- open: Confirm the nine-field decode on the SDS100 (it was done on the SDS150).
- BCD396T category: Remote Control

## Sources

- RC2 p.4
- RC2 p.5
- X36 p.3 (command list)
- BCD396T p.12
- RC2 p.4
- RC001 p.5
- RC200 p.5
- RESEARCH ../NEXT.md
- RADIO 2026-09-29 fw 1.23.15 (sds100-observed.json#STS)
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB p.4
- RESEARCH legacy/bcd396t.md
