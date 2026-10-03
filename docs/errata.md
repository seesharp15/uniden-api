# Errata

Where Uniden's documents are wrong, contradict themselves, disagree with a radio, or say nothing a client needs. Grouped by document, each item with its evidence. The behaviors these gaps hide are described on [Protocol](./protocol.md), [State and display](./state-and-display.md) and [Lists and menus](./lists-and-menus.md); per-command errata are on each page of the [command specification](./commands/index.md).

::: info How it is known
Each claim ends with a mark and its source. ● measured on the owner's radio (model, firmware, date) · ◐ documented by Uniden (document and page) · ◔ reported by a third party who tested it · ? inferred, untested · ≠ sources conflict (each side cited). The source keys are explained on [Sources](./sources.md).
:::

Three versions of the SDS specification exist in hand: V0.01 (2018, SDS100), V1.02 (2023, SDS100 and SDS200) and V2.00 (2025, adds the SDS150). V1.01 and V1.03 are not in hand. ◐ [RC2 p.2] [RC200 p.1] [RC001 p.1] Page numbers are PDF pages, because the printed footers mix "/37" and "/38". ◐ [RC2 pp.3–37] Except where noted, an error in V2.00 is also in the older versions. ◐ [RESEARCH hub/notes/rc-vs-existing-docs.md]

## SDS Remote Command Specification

### Wrong, or contradicted by a radio

| Topic | The document says | The evidence | How known |
|---|---|---|---|
| `SQK` and `DQK` get reply | The reply repeats the scope keys before the 100 states | The SDS100 sends exactly 100 states with no prefix; take the last 100 fields | ≠ [RC2 pp.6–7] [RADIO 2026-09-29 fw 1.23.15] |
| `AVD` request | No comma before `STATUS` | The spec's own example and Uniden's client both put one there | ◐ [RC2 pp.7, 14] ◔ [RH536 RemoteCommand.cs] |
| `GW2` | The request and reply under the `GW2` heading both say `GWF` | Copy error; the command list and history say `GW2` | ◐ [RC2 pp.2–3, 11] |
| `SQL` | Its level field is labelled Volume Level | Copy error from `VOL` | ◐ [RC2 p.13] |
| `VOL` and `SQL` set reply | The bare name, `VOL` | The SDS100 and SDS200 send `VOL,OK`; the SDS150 sends the bare name | ≠ [RC2 p.12] [RADIO 2026-09-29 fw 1.23.15] [SDSCTL docs/supported-models.md] [WEB github/readmes/albeebe_radiocli_research_protocol.md] |
| `Mode` and `V_Screen` lists | Fourteen modes and a list of screens | The radios also report Audio Replay and Remote Mode; treat the lists as examples. Trunk Scan Hold, once thought missing, is on the list | ≠ [RC2 p.19] [RADIO 2026-09-29 fw 1.23.15] [WEB github/readmes/albeebe_radiocli_research_protocol.md] |
| `ReplayMode` | Only `USER_REC` | The SDS100 reports `INNER_REC` | ≠ [RC2 p.26] [RADIO 2026-09-29 fw 1.23.15] |
| Modulation vocabulary | Auto, AM, NFM, FM, WFM, FMB | `QSH` in the airband produced `WFMB` | ≠ [RC2 pp.20–21] [RADIO 2026-10-01 fw 1.23.15] |
| `GCS` | No model restriction | The SDS100 refuses it on 1.23.15 and 1.26.01; an SDS150 returned a state 8 and an extra field, both outside the table | ≠ [RC2 p.12] [RADIO 2026-09-28 fw 1.23.15] [SDSCTL docs/supported-models.md] [WEB github/readmes/albeebe_radiocli_research_protocol.md] |
| `KAL` | No response | `ERR` on an SDS200E running 1.23.15; silent on an SDS150 | ≠ [RC2 p.12] [WEB github/2E0LXY_SDS200.html] [WEB github/readmes/albeebe_radiocli_research_protocol.md] |
| `PWF` | Pushes FFT frames | An SDS200 on 1.26.01 answered `PWF,OK` and pushed nothing; frames came only per `GWF` request, one 240-value frame each | ≠ [RC2 p.11] [SDSCTL docs/advanced-protocol-research.md] |
| `GW2` binary | A binary FFT | `GW2,1,ON` answered `ERR` on that SDS200 | ≠ [RC2 pp.11–12] [SDSCTL docs/advanced-protocol-research.md] |
| `GST` `COLOR_MODE` | A waterfall-display field | On an SDS150 it followed the global Color/Black/White display setting with the waterfall never opened | ≠ [RC2 p.11] [WEB github/readmes/albeebe_radiocli_research_protocol.md] |
| Key sheet | The SDS100 column has a Range key `R` | The SDS100 has no such key; `KEY,R` does nothing | ≠ [RC2 p.37] [MAN p.23] [WEB github/readmes/albeebe_radiocli_research_protocol.md] |
| `MSI` error form | A `MenuErrorMsg` child with text and a scan button | The SDS100 sends `MenuType="TypeError"` outside a menu and an empty document under a popup | ≠ [RC2 p.35] [RADIO 2026-09-29 fw 1.23.15] |
| `HLD` scope | The prose says system, department or channel | The target sheet allows sites, TGIDs, search and Close Call frequencies, weather and tone-out channels, hits and recordings; follow the sheet | ◐ [RC2 pp.7, 14] |
| GLT folder kind | `UREC` on the GLT sheet, `UREC_FOLDER` on the target sheet | Uniden's client asks for `UREC_FOLDER` | ◐ [RC2 pp.14–15] ◔ [RH536 Form_PlayMode_UserRec.cs] |
| Avoid legend | The GLT sheet lists Off and T-Avoid | ScannerInfo also uses Avoid | ◐ [RC2 pp.15, 19] |
| Custom service slots | `CST1`–`CST10` in the grammar, `ST1`–`ST10` on the sheet | Same slots, two names | ◐ [RC2 pp.8, 36] |
| GLT example | A favorites list with `N_Tag="999"` | The tag range is 0–99 | ◐ [RC2 pp.5, 16] |
| ScannerInfo example | Mode Trunk Scan Hold on a conventional system, and no closing tag | Real documents close; the pairing is impossible | ◐ [RC2 p.17] ◔ [WEB radioreference-forums/psi-clear-buffer-393843-p1.html] |
| Other malformed examples | LCN Finder rows lack their closing `/>`; an overlay example is unclosed; a LcnMonitor attribute has spaces around `=` | Parse real replies; do not repair the examples | ◐ [RC2 pp.24, 28, 32] |
| P25 Activity Log table | Identifier-update fields on the time-and-date row | A row misalignment | ◐ [RC2 p.30] |
| Band Scope step | `833` printed among steps in 10 Hz units, labelled "833kHz" elsewhere | 8.33 kHz; the same typo since V0.01 | ◐ [RC2 p.33] [RC001 p.24] ? inferred |
| `JPM` scan index | Printed `0xFFFFFFFF` | Notation: the wire takes decimal; Uniden's client sends -1 | ◐ [RC2 p.8] ◔ [RH536 Form_PlayingSubWindows.cs] |
| Revision history | No line for `VOL` or `SQL`, though both are shaded new in V2.00 and absent from V1.02; `KEY` is shaded as changed with identical text | The firmware answered `VOL` in 2018, so this is documentation lag | ◐ [RC2 pp.2, 4, 12–13] [RC200 p.3] [RESEARCH sources/rbn-sieve-fw10301.json] ? inferred |

The radio's own misspellings are part of the wire format and must be kept: `RETURN_PREVOUS_MODE`, `Tgidype`, `ReceiveStaus`, `Logginig`. ◐ [RC2 pp.10, 15, 28]

### Silent

| Topic | What is missing | What is known instead | How known |
|---|---|---|---|
| Link settings | Baud, parity, flow control, connection procedure | 115200 8N1 in practice | ◐ [RC2] (absent) ◔ [WEB radioreference-forums/sds100-putty-385843-p1.html] |
| Error taxonomy | Meaning of `ERR` versus `NG`, timeouts, retries | `ERR` is format or value, `NG` is "not now" in the family's documents | ◐ [BCD396T p.7] [HP1 p.4] |
| Validation | That only the field count is checked; the 256-byte buffer | Both measured | ● [RADIO 2026-09-29 fw 1.23.15] |
| Program mode | The "Program Mode Only" column is empty | `PRG` exists and has no working exit | ◐ [RC2 p.3] ● [RADIO 2026-09-28 fw 1.23.15] |
| `GSI` and `PSI` | The request lines and the reply header | `GSI,<XML>,` on the SDS100 | ● [RADIO 2026-09-28 fw 1.23.15] |
| `PSI` | The interval's units, limits, the stop form and the acknowledgement | Third parties' practice only; see [Analysis and streams](./analysis-and-streams.md) | ◐ [RC2 p.17] |
| `KEY` modes | No enumeration; only `KEY,E,P` | The BCD396T defines P, L, H, R; Uniden's client presses with H and releases with R | ◐ [RC2 p.25] [BCD396T p.10] ◔ [RH536 Form1.cs] |
| `STS` tail | Nine reserved fields | The x36 documents name the last two backlight colour and dimmer; Uniden's client names all nine | ◐ [RC2 p.5] [X36 p.5] [PLAN017 p.4] ◔ [RH536 Form1.cs] |
| `GST` | `MUTE` values; formats of `FREQ`, `CF`, `LOWER`, `UPPER` | Unknown | ◐ [RC2 p.11] |
| Waterfall data | Units, range, cadence; `GW2` byte width, sign and order | An SDS200 sent lowercase hex text from `GWF` | ◐ [RC2 pp.11–12] ◔ [SDSCTL docs/advanced-protocol-research.md] |
| `HLD`, `APR` | No release form for a hold; no pause state or query | On the SDS100 the hold's soft key toggles it off again | ◐ [RC2 pp.7, 34] ◔ [RF docs/live/sds100-behavior.md] |
| `DTM`, `LCR` | Daylight-saving encoding; location units and range limits | The manual gives a 0–50 mile range | ◐ [RC2 pp.8–9] [MAN p.26] |
| `MNU` | No entry point for Analyze, Discovery, Waterfall, Display Options or Location | Reach them by key presses | ◐ [RC2 p.9] |
| `MSI` | Which items it hides, and how long listings page | The x36 Menu Tree marks hidden items; the SDS100 caps a listing at 20 | ◐ [MT107 p.4] ◔ [RF docs/live/sds100-behavior.md] |
| ScannerInfo | Attributes of `DispFormat` and `CC_Counters`; a `Backlight` attribute in the example; units of `Battery` and `Rssi` | Preserve what arrives | ◐ [RC2 pp.17–19] |
| Activity Log | Line terminator | Assumed CR | ◐ [RC2 p.29] |
| Display glyphs | V2.00 drops the pointer to the font document | V0.01 and V1.02 point to it; the SDS200 font document is published | ◐ [RC001 p.5] [RC200 p.5] [FONT] |
| Sub Audio codes | V2.00 still refers to a Sub Audio sheet it no longer contains | V1.02 has it | ◐ [RC2 pp.20–22] [RC200 pp.36–38] |
| Removed modes | Band Scope, Raw Data Output and RF Power Plot are "Removed in SDS100" with nothing said of the SDS200 or SDS150 | The SDS100 removal dates from V0.01 | ◐ [RC2 pp.32–34] [RC001 p.34] |

Two items marked open by earlier readings of V2.00 are answered by V1.02: `GWF` takes type 1 ◐ [RC200 p.12], and the Sub Audio codes are listed there. ◐ [RC200 pp.36–38] V0.01 also explains why `RfPowerPlot` keeps an attribute table while missing from the mode matrix: the row was struck as removed for the SDS100 and later deleted. ◐ [RC001 p.18] [RC200 p.17]

## BCDx36HP documents

| Document | Item | Evidence | How known |
|---|---|---|---|
| Remote Command Spec V1.05 | The command list has no `VOL` or `SQL` | Uniden's own client for the x36 line polls both | ≠ [X36 p.3] [RH536 Form1.cs] |
| Remote Command Spec V1.05 | `SAL` is expanded as Sub Audio Lockout | The SDS specs never expand it | ◐ [X36 p.12] [RC2 p.15] |
| Remote Command Spec V1.05 | `URC` lists error 0004, RTC lost | Uniden's client knows only 0001–0003 | ◐ [X36 p.10] ◔ [RH536 RemoteCommand.cs] |
| Remote Command Plan v0.17 | `FTX`, `FPR`, `FRX`, `DIR`, `SUS` and `BFH` are marked Delete | The SDS100 still answers `DIR`, `FTX`, `FRX` and `FPR` with `NG` | ≠ [PLAN017 p.3] ● [RADIO 2026-09-28 fw 1.23.15] |
| Remote Command Plan v0.17 | `FTX` writes a file to the card; `FPR` then `FRX` read one out | An earlier community reading had the directions reversed | ◐ [PLAN017 pp.9–10] |
| Menu Tree V1.07 | Marks items hidden from `MSI`, among them Analyze and Band Defaults | Matches the SDS100, whose top menu skips Analyze in `MSI` | ◐ [MT107 p.4] ● [RADIO 2026-09-29 fw 1.23.15] |

The SDS specification was created from the x36 specification V1.05 ◐ [RC2 p.2], so x36 leftovers remain in it: BCD536HP key columns, BCD436HP soft-key notes, a Wi-Fi property and a 2014 copyright in an example. ◐ [RC2 pp.19, 24–25, 37]

## SDS200 Virtual Serial on Network V1.00

- The text calls the fragment marker a "Foot" node while the example uses `<Footer>`. ◐ [VSN pp.3–4] sdsctl accepts both. ◔ [SDSCTL docs/transports.md]
- The cover is dated 2019 and the only revision row 2018. ◐ [VSN pp.1–2]
- Silent on authentication, discovery and retry timing. Discovery by `SUS` is only in the x36 plan and Uniden's client. ◐ [PLAN017 p.11] ◔ [RH536 SearchUnidenScanner.cs]

## HomePatrol-1 Remote Control Specification V2.05

- The checksum is called a 2-byte value, yet the SDS100 sends it as three or four decimal digits, such as `471` and `1018`. ≠ [HP1 p.4] [RADIO 2026-09-28 fw 1.23.15]
- `RMT VERSION` should return firmware, database and help versions; the SDS100 returned the model instead. ◐ [HP1 p.7] ◔ [RESEARCH sources/owner-notes-2026-10-01.json]

## File Specification

The SDS File Specification V2.00 has its own errors. The most important for a reader or writer of card files: ◐ [RESEARCH hub/notes/filespec-v2.md]

| Item | The document says | Evidence | How known |
|---|---|---|---|
| Hex time-stamp folder names | An example that has lost a digit, and a C sample that parses base 10 | Both wrong | ◐ [FS2 p.5] |
| Trunk record field 14 | Site Hold Time in the format box, System Hold Time in the parameter list | Internal conflict | ◐ [FS2 pp.11–12] |
| `DQKs_Status` | Described as the favorites-list quick status | It holds department quick keys | ◐ [FS2 p.15] |
| scanner information | A note that the model is a BCD536HP | An x36 leftover | ◐ [FS2 p.18] |
| `CountyInfo` | Format box says `County`; a field is spelled `TruniId` | Real files use `CountyInfo` | ◐ [FS2 p.19] ● [RESEARCH hub/notes/filespec-v2.md] |
| `DisplayOption` | Lists ScnDisp Mode with no column | Real files put it in reserve field 10 | ◐ [FS2 p.23] ● [RESEARCH hub/notes/filespec-v2.md] |
| `CloseCall` | Description copied from the band-plan record | Copy error | ◐ [FS2 p.26] |
| `Waterfall` | Field names differ between format and parameter list | Internal conflict | ◐ [FS2 p.27] |
| Display layouts | `DispColorId` where the layout id is meant | Typo | ◐ [FS2 p.35] |
| `TrunkDiscovery` | First field "Reverse", "Logginig", and two parameters swapped | Typos | ◐ [FS2 p.44] |
| Filter values | The Wide filters appear with no revision entry, and the app-data copies omit them | Internal conflict | ◐ [FS2 pp.2, 47–48] |
| Discovery delay | Two different value lists | Internal conflict | ◐ [FS2 p.50] |
| SDS150 display item | USB Vbus Voltage reuses another item's code | Possible collision | ◐ [FS2 p.59] |

Files the radio and Sentinel really write also differ from the document: `None` for an unset quick key, the misspelling `Infinte` in the waterfall hold time, two extra fields on discovery run records, and an `ENCRYPTED` audio mode in trunk discovery logs. ● [RESEARCH hub/notes/filespec-v2.md] An SDS100's favorites-list index record carried 118 fields where 117 are documented. ◔ [SDSCTL docs/favorites-format-research.md] A reader should keep empty fields and tolerate extra or missing trailing fields. ? inferred. More on [Files and the card](./files-and-card.md).

## Owner's manual

- Func stays lit for 3 s by the manual and 4 s on the SDS100. ≠ [MAN p.23] [RF docs/live/sds100-behavior.md]
- The manual says Select Lists to Monitor does not change a list's quick-key status, and an `FQK` write on the SDS100 did not change which lists were scanned while the menu path did. The quick key and the monitor flag may be two separate states. ◐ [MAN p.31] ● [RADIO 2026-09-28 fw 1.23.15] ? inferred
