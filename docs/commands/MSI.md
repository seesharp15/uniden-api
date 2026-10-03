# `MSI` — Menu status info

Returns the menu level the radio is showing as XML: title, type, current value and selection, up to 20 items, or the input constraints of a text, number or location entry.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | measured |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05 |
| Effect (worst form) | read-only |
| Paged reply | yes (Footer EOT) |
| Reply classes seen | `xml` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | Many reads by the owner's tools and the RadioFreq recorder; 20-item pages; hidden entries. |
| SDS150 | ◔ reported | 1.00.37 | radiocli built a menu tree from it; listings truncated (20 of 50, 26 of 147) or empty. |
| SDS200 | ◔ reported | 1.26.01 | sdsctl's get_msi uses the bounded-XML path on this firmware; 2E0LXY's client lists MSI over UDP (SDSCTL docs/advanced-protocol-research.md). |
| BCD436HP | ◐ documented |  | X36 pp.10-11, 34; the x36 Menu Tree Specification marks which items 'hide on MSI response'. |
| BCD536HP | ◐ documented |  | X36 pp.10-11, 34. |

## Forms

### `MSI` (get)

Effect: **read-only**. Requires: in-menu

Reply: `MSI,<XML>, followed by <MSI Name Index MenuType Value Selected> with MenuItem, MenuInput, MenuLocation or MenuErrorMsg children and a Footer` (XML document MSI)

- Outside a menu (scanning, replay, Quick Key Navigation) the radio answers MenuType="TypeError" with a footer only, its text saying the scanner is in a state that cannot be remote controlled; with a popup up the document is empty [RESEARCH sources/sds100-observed.json#MSI; RF docs/live/sds100-behavior.md].
- At most 20 MenuItems per read, with <Footer No="1" EOT="0"/> when more exist and no way to request a second page; move the cursor with the knob keys and read again [RF docs/live/sds100-behavior.md].

## History

- **X36 1.02**: 'Added description MSI' and 'Added sheet MSI' (p.2); X36 1.05 has the same sheet (pp.10-11, 34).
- **RC001 0.01**: Command page present (p.11); the MSI sheet is lost with the truncated PDF.
- **RC200 1.02**: Sheet present (pp.10, 33).
- **RC2 2.00**: Unchanged (pp.10, 35).

## Timing

- MSI lags a key press: right after a key it can still describe the previous level; wait until Name matches the screen title [RF docs/live/sds100-behavior.md].

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-29 | SDS100 1.23.15 | `MSI (while scanning or in replay)` | `MSI document with MenuType="TypeError" and a Footer only` | With a PopupScreen showing, the reply is empty. From session transcripts (03db7bc2), to re-check. (RESEARCH sources/sds100-observed.json) |

## Reported

Seen by someone else on their hardware, or in notes this project does not treat as a source of truth; not repeated here yet.

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-29 | SDS100 1.23.15 | `MSI (top menu)` | `MenuItem Index 0-7 then 9-15; Index 8 (Analyze) absent. Settings skips Index 6 and 9` | Hidden by design: the x36 Menu Tree Specification marks Analyze, Band Defaults and others 'hidden on MSI response'. On the SDS100 the screen also shows Freq Avoids, Band Defaults, Restore Options and Edit Band Plan that MSI omits; with the cursor on one, Value and Selected report it while the items skip its Index, and MSV with that Index still works. From RadioFreq's notes on the same radio; not a source of truth, so reported until repeated here. (RF docs/live/sds100-behavior.md) |
| 2026-09-29 | SDS100 1.23.15 | `MSI (Select Favorites or Select Service with many rows)` | `20 MenuItems and <Footer No="1" EOT="0"/>` | No page 2 can be asked for; the Select Service screen itself returned no items in another session, where MSV,1 set Selected without moving the cursor and two KEY,E presses toggled a row. From RadioFreq's notes on the same radio; not a source of truth, so reported until repeated here. (RF docs/live/sds100-behavior.md) |
| 2026-09-29 | SDS100 1.23.15 | `MSI (Set Delay Time, a number entry)` | `<MSI ... MenuType="TypeInput" Value="2"><MenuInput MaxLength="3" EnableKeys="0123456789" AddedInformation="(sec)"/>` | Value is the stored value, empty when unset. A value list opens with the cursor on the current setting (Selected equal to that row's Index); a submenu opens on its first entry; both are TypeSelect and Value/Selected follow the cursor, so the read cannot tell them apart. From RadioFreq's notes on the same radio; not a source of truth, so reported until repeated here. (RF docs/live/sds100-behavior.md) |
| 2026-09-29 | SDS100 1.23.15 | `MSI (Select Lists to Monitor or Select Service Types)` | `MenuItems with Value="On", "Off" or "---"` | On/Off rows. The root Index is a firmware pointer, not stable across levels; match levels by Name. From RadioFreq's notes on the same radio; not a source of truth, so reported until repeated here. (RF docs/live/sds100-behavior.md) |

## Errata

- The sheet gives Selected no value and prints IsLatitude's meaning as 'Lan' [RC2 p.35]; Selected is the Index of the row under the cursor on the SDS100.
- The spec's own error form is a MenuErrorMsg child with Text and ScanButton [RC2 p.35]; what the SDS100 sends outside a menu is MenuType="TypeError" with the message, and an empty document under a popup.
- Listings are truncated without saying so on the SDS150: a 50-area layout editor listed 20, a 147-colour picker 26, Customize nothing, and a favorites-list menu omitted Review Avoids [WEB radiocli oddities]. On the SDS100 the cap is 20 with a Footer. Whether the cut is a fixed first N or a window that follows the cursor is unmeasured.
- The V0.01 PDF ends before its MSI sheet [RC001 p.34].

## Notes

- The listing is the only thing that carries an Index and the screen (STS/GST) is the only complete listing; anything that needs both reads both [WEB radiocli oddities].
- A menu that is hidden from MSI must be walked with KEY presses and checked against STS; its items still accept MSV by Index once the cursor is on them [RF docs/live/sds100-behavior.md].
- E on a value takes it and returns to the parent with no popup; toggle rows re-show the same level with the value flipped [RF docs/live/sds100-behavior.md; RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md].
- Popup text inside the XML uses bare CRs [RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md].

## Sources

- RC2 p.10
- RC200 p.10
- RC001 p.11
- X36 p.10
- RADIO 2026-09-29 fw 1.23.15 (sds100-observed.json#MSI)
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- RF docs/live/sds100-behavior.md
- WEB github/readmes/albeebe_radiocli_research_oddities.md
- WEB github/readmes/albeebe_radiocli_research_menu-tree.md
- WEB uniden-info/BCDx36HP_MenuTreeSpecification_V1_07.pdf
- WEB github/2E0LXY_SDS200.html
- SDSCTL docs/advanced-protocol-research.md
