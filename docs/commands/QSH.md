# `QSH` — Tune and enter quick-search hold

Tunes the radio to a frequency in Quick Search Hold.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | conflicting |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05, BCD396T 7.13 |
| Effect (worst form) | reversible |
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

### `QSH,<frequency>` (main)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `frequency` | freq-mhz | required |  |

Reply: `QSH,OK`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-10-01 | SDS100 1.23.15 | `QSH,1315500` | `QSH,OK; GSI: Quick Search Hold, Freq 131.550000MHz, Mod="WFMB"` | QSH takes no modulation on the SDS and picked WFMB in the airband, not AM. Neither the Srch/CloCall Opt menu nor Search for... has a modulation item. Working route to AM: a favorites channel with Set Modulation, then HLD. (RESEARCH sources/sds100-observed.json) |

## Errata

- Band defaults give AM for 108-136.99 MHz; the radio chose WFMB after QSH. Quick search may keep the last-used modulation (open).

## Notes

- RC2 docs: Unavailable in menu mode, direct entry, or quick save. Frequency units are inferred as 100 Hz from p.14; tune accepts MHz or Frequency.
- BCD396T: NG in Menu Mode, during Direct Entry or Quick Save. Parameters such as STP change the Srch/CloCall options.
- pitfalls: Invalid in Menu Mode, during Direct Entry and during Quick Save
- pitfalls: No modulation parameter on the SDS; in the airband it chose WFMB, not the band default AM; workaround: a favorites channel with Set Modulation, then HLD
- pitfalls: `WFMB` is not in any spec's Mod vocabulary (Auto/AM/NFM/FM/WFM/FMB)
- interactions: Observed: `QSH,1315500` → `QSH,OK`; GSI then showed Quick Search Hold, 131.550000 MHz, `Mod="WFMB"`
- BCD396T category: Remote Control

## Sources

- RC2 p.4
- X36 p.3 (command list)
- BCD396T p.11
- RADIO 2026-10-01 fw 1.23.15 (sds100-observed.json#QSH)
- RESEARCH legacy/bcd396t.md
- MAN p.55
