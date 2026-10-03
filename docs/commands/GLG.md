# `GLG` — Get reception status

One-line summary of the current reception: frequency, modulation, attenuator, tone code, system/department/channel names, squelch, mute and three later fields; all empty when idle.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | conflicting |
| Documented in | BCD396T 7.13 |
| Effect (worst form) | read-only |
| Reply classes seen | `CMD,ERR`, `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers on the owner's radio (2026-09-28 walk or later session); answered on fw 1.03.01 (rbn's sieve, 2018); Undocumented, 12 fields |
| SDS150 | · unknown |  | Undocumented, 12 fields |

## Forms

### `GLG` (main)

Effect: **read-only**

Reply: `GLG,,,,,,,,,,,,`

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `GLG` | `GLG,,,,,,,,,,,, (12 empty fields)` | 12 fields where the BCD396T spec has 9, so later models added three. rbn's fw 1.03.01 capture shows them filled: two empty and one NONE. Empty because nothing was being received. (RESEARCH sources/sds100-observed.json) |
| 2026-09-28 | SDS100 1.23.15 | `GLG,` | `GLG,ERR` | 12 fields where the BCD396T spec has 9, so later models added three. rbn's fw 1.03.01 capture shows them filled: two empty and one NONE. Empty because nothing was being received. (RESEARCH sources/sds100-observed.json) |

## Errata

- Field 12: `NONE` on the SDS100 1.03.01 capture, `227` on the SDS150; one project calls GLG 'XML telemetry' while captures show a comma line.

## Notes

- undocumented catalog: Get reception status. Twelve fields: the… (371 characters; display dump reduced to its shape)
- rbn: While receiving. 12 fields: frequency with a decimal point, FM, ATT 0, tone 97 (CTCSS 179.9 Hz in the BCD396T code table), system, department, channel, SQL 0, MUT 1, two empty fields, NONE.
- BCD396T: 9 fields. Empty until a frequency or TGID is detected. NAME1 system or search, NAME2 group, NAME3 channel. CTCSS/DCS is a code 0-231.
- pitfalls: Takes no arguments; `GLG,0` refused (SDS150)
- interactions: Tone 97 = CTCSS 179.9 Hz in the family's code table
- open: Capture GLG while receiving on 1.23.15 and name fields 10-12.
- BCD396T category: Remote Control

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- BCD396T p.14
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#GLG)
- RESEARCH sources/rbn-sieve-fw10301.json
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH legacy/bcd396t.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p2.html
