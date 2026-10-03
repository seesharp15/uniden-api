# `GLG` — Get reception status

One line describing the current reception: frequency or TGID, modulation, attenuation, tone code, system/department/channel names, squelch, mute and three later fields; every field empty when nothing is being received.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | conflicting |
| Documented in | BCD396T 7.13 |
| Effect (worst form) | read-only |
| Reply classes seen | `data`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | 12 fields; empty when idle; filled while receiving (rbn capture, 1.03.01) |
| SDS150 | ◔ reported |  | radiocli: 12 fields; ProScan uses GLG |

## Forms

### `GLG` (get)

Effect: **read-only**

Reply: `GLG,<freq/tgid>,<mod>,<att>,<tone>,<name1>,<name2>,<name3>,<sql>,<mute>,<tag1>,<tag2>,<f12>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `freq_tgid` | string | required | frequency with a decimal point, or TGID |
| `mod` | string | required | AM/FM/NFM/WFM... |
| `att` | int | required |  |
| `tone` | int | required | CTCSS/DCS code 0-231 in the family code table |
| `name1` | text | required | system or search name |
| `name2` | text | required | department or group name |
| `name3` | text | required | channel name |
| `sql` | int | required |  |
| `mute` | int | required |  |
| `tag1` | string | required |  |
| `tag2` | string | required |  |
| `f12` | string | required | NONE on the SDS100 1.03.01 capture; a number on the SDS150 |

- Takes no arguments; GLG,0 is refused and the one-empty-field form GLG, answers GLG,ERR.
- The BCD396T spec has nine fields (through mute); three were added on later models.
- tone 97 decodes to CTCSS 179.9 Hz in the family code table.

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `GLG` | `GLG,,,,,,,,,,,,` | Twelve empty fields because nothing was being received. (RESEARCH sources/sds100-observed.json) |
| 2026-09-28 | SDS100 1.23.15 | `GLG,` | `GLG,ERR` | The one-empty-field form is rejected. (RESEARCH sources/sds100-observed.json) |

## Errata

- Field 12 reads NONE on the SDS100 1.03.01 capture and a number on the SDS150; one project describes GLG as XML, but every capture is a comma line.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- BCD396T p.14
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#GLG)
- RESEARCH sources/rbn-sieve-fw10301.json
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH legacy/bcd396t.md
