# `VOL` — Read/write volume

Reads or sets the volume.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | conflicting |
| Documented in | RC2 2.00, BCD396T 7.13 |
| Effect (worst form) | setting |
| Reply classes seen | `CMD,OK`, `ERR`, `data`, `none` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answered on fw 1.03.01 (rbn's sieve, 2018); 0-15 |
| SDS150 | ◐ documented |  | 0-15 |
| SDS200 | ◐ documented |  | 0-29 |
| BCD436HP | · unknown |  | not in X36 1.05 (2017); later x36 firmware untested |
| BCD536HP | · unknown |  | not in X36 1.05 (2017); later x36 firmware untested |

## Forms

### `VOL` (get)

Effect: **read-only**

Reply: `VOL,<level>`

### `VOL,<level>` (set)

Effect: **setting**

| Field | Shape | | Meaning |
|---|---|---|---|
| `level` | int | required |  |

Reply: `VOL`

## History

- **SDS spec V2.00**: Introduced (first documented in RC2).

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-29 | SDS100 1.23.15 | `VOL,fdsjfkdls,fd` | `ERR` | Only the field count is checked. An unreadable value set the volume to 0. 99 is accepted though the range is 0-15. (RESEARCH sources/sds100-observed.json) |
| 2026-09-29 | SDS100 1.23.15 | `VOL,fdsjfkdlsfd` | `VOL,OK` | Only the field count is checked. An unreadable value set the volume to 0. 99 is accepted though the range is 0-15. (RESEARCH sources/sds100-observed.json) |
| 2026-09-29 | SDS100 1.23.15 | `VOL,99` | `VOL,OK` | Only the field count is checked. An unreadable value set the volume to 0. 99 is accepted though the range is 0-15. (RESEARCH sources/sds100-observed.json) |
| 2026-09-29 | SDS100 1.23.15 | `VOL + 255 chars padding + CR (256 bytes)` | `answered` | The receive buffer is 256 bytes including the CR. (RESEARCH sources/sds100-observed.json) |
| 2026-09-29 | SDS100 1.23.15 | `257 bytes` | `no reply, link wedged` | The receive buffer is 256 bytes including the CR. (RESEARCH sources/sds100-observed.json) |
| 2026-09-29 | SDS100 1.23.15 | `258 bytes` | `ERR` | The receive buffer is 256 bytes including the CR. (RESEARCH sources/sds100-observed.json) |

## Errata

- Set acknowledgement: the spec prints bare `VOL` and the SDS150 returns the bare name; the SDS100 returns `VOL,OK`.

## Notes

- RC2 docs: SDS100/SDS150 0-15; SDS200 0-29. Setter acknowledgement is a bare VOL line, not necessarily VOL,OK.
- rbn: Not in V0.01; documented by V2.00.
- BCD396T: 0 off, 1-15.
- pitfalls: Only arity is checked: `VOL,fdsjfkdlsfd` → OK and volume 0; `VOL,99` → OK
- interactions: PSI/GSI Property VOL gave '0-29 or 0-15' since 2018
- interactions: Works in program mode
- firmware: In spec V2.00 only (shaded, no history line); active on SDS100 1.03.01 already
- BCD396T category: Volume Level Settings

## Sources

- RC2 p.12
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- BCD396T p.35
- RC2 p.2
- RC001 p.20
- RADIO 2026-09-29 fw 1.23.15 (sds100-observed.json#VOL)
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#VOL)
- RESEARCH sources/rbn-sieve-fw10301.json
- WEB github/readmes/albeebe_radiocli_research_protocol.md
