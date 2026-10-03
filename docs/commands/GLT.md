# `GLT` — Enumerate scanner objects

Lists favorites lists, systems, departments, sites, channels, avoids, tone-outs, search banks, recordings and discovery sessions as XML.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | conflicting |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05 |
| Effect (worst form) | read-only |
| Paged reply | yes (Footer EOT) |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 |  |
| SDS150 | ◐ documented |  |  |
| SDS200 | ◐ documented |  |  |
| BCD436HP | ◐ documented |  | X36 1.05 |
| BCD536HP | ◐ documented |  | X36 1.05 |

## Forms

### `GLT,<kind>[,<parent_index>]` (main)

Effect: **read-only**

| Field | Shape | | Meaning |
|---|---|---|---|
| `kind` | enum {} | required | seed: fill the value set |
| `parent_index` | index | required |  |

Reply: `GLT,<XML>, followed by GLT XML`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `GLT,NOPE` | `GLT,<XML> (full favorites list)` | Bad argument ignored. (RESEARCH sources/sds100-observed.json) |
| 2026-10-01 | SDS100 1.23.15 | `GLT,FL with 53 lists` | `reply longer than the library read; the tail arrived as the next command's reply (FrameError on JPM)` | A long multi-frame GLT,FL can leave a fragment in the buffer that the uniden_sds library then reads as the next reply. Library bug to fix; reading until quiet works. A newly created favorites list does not appear in GLT,FL until scanning loads it. (RESEARCH sources/sds100-observed.json) |

## Errata

- Long lists: on the SDS100 a 53-list GLT,FL arrived in several frames, its tail read as the next reply; on the SDS150 replies are capped near 1 KB with `<Footer No="1" EOT="0"/>` and re-asking returns the same first part (9 of 10 banks, 7 of 40 channels). Over SDS200 UDP the Virtual Serial spec shows numbered footers up to EOT=1.

## Notes

- RC2 docs: Lists include favorites, systems, departments, sites, channels, avoids, recordings and discovery sessions. See lists.md. Indices are handles invalidated by a changed DB_Counter.
- pitfalls: An unknown kind returns the favorites list with no error: `GLT,NOPE`; check the element names in the reply
- pitfalls: GLT on Full Database systems locked an SDS150 until a power cycle
- pitfalls: Footer `EOT="0"` even on a complete one-frame reply (SDS100)
- interactions: Median 11.3 ms for GLT,FL
- interactions: Works in program mode
- interactions: Avoid legend on the GLT sheet is Off / T-Avoid (no 'Avoid'); ScannerInfo uses Off/T-Avoid/Avoid
- open: Does the SDS100 ever truncate GLT, or always send every frame?
- open: Footer semantics on serial vs UDP.

## Sources

- RC2 p.7
- RC2 p.14
- RC2 p.15
- RC2 p.16
- X36 p.3 (command list)
- RC2 p.7
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#GLT)
- RADIO 2026-10-01 fw 1.23.15 (sds100-observed.json#GLT)
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB github/readmes/albeebe_radiocli_research_oddities.md
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
