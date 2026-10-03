# `QSH` — Tune and enter quick-search hold

Tunes the radio to one frequency and puts it in Quick Search Hold; refused in a menu, during direct entry and during quick save.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | measured |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05, PLAN017 0.17, BCD396T 7.13 |
| Effect (worst form) | reversible |
| Reply classes seen | `CMD,OK`, `CMD,NG`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | QSH,1315500 tuned 131.5500 MHz into Quick Search Hold [RADIO 2026-10-01] |
| SDS150 | ◔ reported |  | Bare QSH answered QSH,NG in radiocli's sweep; the full form was skipped because it changes the mode [WEB radiocli protocol.md] |
| SDS200 | ◐ documented |  | [RC2 p.4]; no capture in the sources |
| BCD436HP | ◐ documented |  | [X36 p.4] |
| BCD536HP | ◐ documented |  | [X36 p.4] |

## Forms

### `QSH,<frequency>` (tune)

Effect: **reversible**. Requires: not-in-menu

| Field | Shape | | Meaning |
|---|---|---|---|
| `frequency` | int | required | No format is printed on the command page [RC2 p.4]. The target sheet's 406.0 MHz example is 4060000 [RC2 p.14], and 1315500 tuned 131.5500 MHz on the SDS100 [RADIO 2026-10-01], so the unit is 100 Hz. |

Reply: `QSH,OK`

Reply: `QSH,NG`

- Invalid in Menu Mode, during Direct Entry and during Quick Save [RC2 p.4] [X36 p.4]. Leave a menu first, for example with MSB,,RETURN_PREVOUS_MODE.
- No modulation field. The radio picks the modulation itself; in the airband the SDS100 chose WFMB rather than the band default AM [RADIO 2026-10-01].
- Undone by resuming scanning (the radio's Scan key, or JPM,SCN_MODE,4294967295 to start from the top [RC2 p.8]).

## History

- **BCD396T 2004**: Nine-parameter form (frequency, step, modulation, attenuation, delay, skip, code search, broadcast screen, repeater), answering QSH,NG in Menu Mode, Direct Entry or Quick Save [BCD396T p.11].
- **X36 1.05**: Command no. 4 of the BCDx36HP spec, reduced to the single frequency field, with the same three invalid states [X36 pp.3-4].
- **RC001 0.01**: Carried into the SDS spec unchanged [RC001 p.4]; identical in V1.02 and V2.00 [RC200 p.4] [RC2 p.4].

## Timing

- Round trip: median 4.5 ms
- No QSH-specific round trip was measured; 4.5 ms is the median over 300 documented read-only sends on SDS100 1.23.15 [RESEARCH ../NEXT.md]. Read GSI about 1.5 s later to confirm the mode, since GSI lags the screen [RF sds100-behavior.md].

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-10-01 | SDS100 1.23.15 | `QSH,1315500` | `QSH,OK; GSI then reported Mode Quick Search Hold, Freq 131.550000MHz, Mod WFMB` | WFMB is in no spec's Mod vocabulary (Auto/AM/NFM/FM/WFM/FMB) [RC2 pp.20-21]. Neither the Srch/CloCall Opt menu nor Search for... has a modulation item. The route to a specific modulation is a favorites channel with Set Modulation, then HLD on it. (RESEARCH sources/sds100-observed.json) |

## Errata

- The command page gives no frequency format [RC2 p.4]; the 100 Hz unit is taken from the target sheet's AVD example [RC2 p.14] and confirmed by the SDS100 measurement [RADIO 2026-10-01].
- Band defaults give AM for 108-136.99 MHz [MAN pp.55-56], yet the radio chose WFMB after QSH [RADIO 2026-10-01]. Whether Quick Search keeps the last-used modulation is open.
- The refusal reply for the three invalid states is not printed in any SDS or x36 version [RC2 p.4] [X36 p.4]; QSH,NG is inferred from the BCD396T [BCD396T p.11] and the SDS150's bare-form reply [WEB radiocli protocol.md].

## Notes

- A wrong field count (bare QSH) gets a bare ERR on the SDS100 under its field-count rule, and the right count gets OK for any value, so validate the frequency in the client [RADIO 2026-09-29].
- Quick Search has no menu item on the SDS100; QSH is the host's way to tune directly [RADIO 2026-10-01].
- radiocli skipped the full form in its sweep because it changes the radio's mode [WEB radiocli protocol.md].

## Sources

- RC2 p.4
- RC2 p.14
- RC200 p.4
- RC001 p.4
- X36 p.3 (command list)
- X36 p.4
- PLAN017 p.4
- BCD396T p.11
- RADIO 2026-10-01 fw 1.23.15
- RESEARCH sources/sds100-observed.json
- RESEARCH legacy/bcd396t.md
- RESEARCH ../NEXT.md
- RF docs/live/sds100-behavior.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- MAN p.55 (band defaults, pp.55-56)
