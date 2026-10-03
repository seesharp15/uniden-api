# State and display

The radio reports what it is doing in two ways: an XML document of its mode, screen, current objects and properties (`GSI` once, `PSI` on a timer), and the screen itself, line by line with a style per character (`STS`, `GST`). This page covers both, how to fold the document into a scan state, and how to draw the screen's icon bytes. The `PSI` push is on [Analysis and streams](./analysis-and-streams.md), the menu read on [Lists and menus](./lists-and-menus.md), framing and reply classes on [Protocol](./protocol.md).

::: info How it is known
Each claim ends with a mark and its source. ● measured on the owner's radio (model, firmware, date) · ◐ documented by Uniden (document and page) · ◔ reported by a third party who tested it · ? inferred, untested · ≠ sources conflict (each side cited). The source keys are explained on [Sources](./sources.md).
:::

## The reads

| Command | Returns | How known |
|---|---|---|
| [`GSI`](./commands/GSI.md) | One `ScannerInfo` document; median 22.8 ms on the SDS100 | ◐ [RC2 pp.7, 17] ● [RADIO 2026-09-28 fw 1.23.15] |
| [`PSI`](./commands/PSI.md) | The same document on a timer until stopped | ◐ [RC2 p.17] |
| [`STS`](./commands/STS.md) | The screen: form string, text and style per line, nine trailing fields; median 11.1 ms | ◐ [RC2 pp.4-5] ● [RADIO 2026-09-28 fw 1.23.15] |
| [`GST`](./commands/GST.md) | The same screen plus LEDs, mute and waterfall state | ◐ [RC2 pp.10-11] |
| [`PST`](./commands/PST.md), [`GS2`](./commands/GS2.md) | Undocumented screen dumps: STS-shaped with a 12-field tail; GST with a caller's tag echoed first | ● [RADIO 2026-09-29 fw 1.23.15] ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md] |

The document lags the screen by about 1.5 s after a hold or a setting changes, so read `STS` to see a key land and `GSI` later to confirm a state. ◔ [RF docs/live/sds100-behavior.md]

## The ScannerInfo document

The reply starts with the line `GSI,<XML>,`, then an XML prolog and a `ScannerInfo` root, and it ends with a closing tag that the spec's example leaves out. ● [RADIO 2026-09-26 fw 1.23.15] ≠ [RC2 p.17] No spec prints the request or reply line; they say only that the format is XML. ◐ [RC2 p.7] Treat missing data as unknown rather than false, and keep elements a client does not recognise. ? inferred from the departures below

The root has two attributes: `Mode`, a readable mode name, and `V_Screen`, a screen id. ◐ [RC2 p.19] The children depend on the screen, per a presence matrix that is a guide rather than a schema. ◐ [RC2 p.18]

| Group | Elements | When present |
|---|---|---|
| Always | `Property`, `AGC`, `DispFormat` | every mode, per the spec |
| Scan hierarchy | `MonitorList`, `System`, `Department`, `Site`, `ConvFrequency`, `TGID`, `SiteFrequency` | scan screens; `Site`, `TGID`, `SiteFrequency` on trunked only |
| Search and Close Call | `SrchFrequency`, `SearchRange`, `SearchBanks`, `CcHitsChannel`, `CC_Bands`, `CC_Counters` | search and Close Call screens |
| Priority | `DualWatch` (PRI, CC, WX) | most scan and search screens |
| Tone-out, weather | `ToneOutChannel`; `WxChannel`, `WxMode` | `tone_out`; `wx_alert` |
| Discovery | `ConventionalDiscovery`, `TrunkingDiscovery` | the discovery screens |
| Analysis, waterfall | `SystemStatus`, `Analyze`, `RfPowerPlot`; `WaterfallBand`, `WaterfallSettings` | analysis screens; `waterfall` |
| Overrides | `ViewDescription`: `InfoArea1`, `InfoArea2`, `OverWrite`, `PopupScreen` with `Button`, `PlainText` | when an override area shows |
| Replay | `ReplayDescription`: `File`, `ReplayMode` | in replay |

All rows ◐ [RC2 pp.18-26]. The full dictionary, with every attribute, value set, carrying screen, version difference and measurement, is in the data package. [data package xml/ScannerInfo.json]

The matrix changed once. The BCDx36HP spec had a `band_scope` column with `RfPowerPlot`, `BandScope` and `BandScopeRange` rows; the first SDS spec struck them; V1.02 deleted them and added the `waterfall` column. ◐ [X36 p.17] [RC001 p.18] [RC200 p.17] `RfPowerPlot` kept its attribute table, which is why it is still in the dictionary. ◐ [RC2 pp.22-23]

### Overrides and popups

`InfoArea1` and `InfoArea2` carry quick-key status strings such as `F0:01234-6*789`, or bank status in custom search. ◐ [RC2 p.24] A digit is an enabled key, `-` a key with nothing assigned, `*` a disabled key. ◔ [MARKS SDS_100_200#display] A transient `PopupScreen` shows for one to two seconds; one with `Button` children waits, and a button is pressed by sending `KEY,<KeyCode>,P`. ◐ [RC2 pp.24-25] A toast such as "System Hold On" shows for about 2 s and swallows a key pressed meanwhile. ◔ [RF docs/live/sds100-behavior.md]

### Where the radio departs from the dictionary

| Item | Documented | Seen on the wire | How known |
|---|---|---|---|
| `Property Sig` | 0-4 | 5 | ≠ [RC2 p.19] [RADIO 2026-09-26 fw 1.23.15] |
| `Property Rssi` | "0-", example `0.377` | dBm-like integers (-84; -88 to -96 receiving), `-999` idle | ≠ [RC2 pp.17, 19] [RADIO 2026-09-29 fw 1.23.15] |
| `Property Backlight` | in examples, in no table | `100` or `0`, following the light key | ≠ [RC2 p.19] ◔ [RF docs/live/sds100-behavior.md] |
| `Property WiFi`, `Battery` | listed | absent | ● [RADIO 2026-09-26 fw 1.23.15] |
| `Property F` | Off/On | absent inside a menu | ● [RADIO 2026-09-28 fw 1.23.15] |
| `AGC`, `DispFormat` | all modes | never arrive; `DispFormat` has no attributes in any version | ≠ [RC2 p.18] [RADIO 2026-09-26 fw 1.23.15] |
| `UnitID` element | absent from every version | bare `<UnitID />` on a trunked system, filled during a P25 call | ● [RADIO 2026-09-26 fw 1.23.15] |
| `Freq` | `xxxx.xxxxMHz` | six decimals with a leading space | ● [RADIO 2026-09-26 fw 1.23.15] |
| `RecSlot`, `SetSlot` | "Slot 1/2/None" | `Slot None`: the word before every value | ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md] |
| `Mod` | Auto, AM, NFM, FM, WFM, FMB | also `WFMB` after a quick search in the airband | ● [RADIO 2026-10-01 fw 1.23.15] |
| `P25Status` | 14 values | also `P25P2` in replay | ● [RADIO 2026-09-29 fw 1.23.15] |
| `ReplayMode Mode` | `USER_REC` | `INNER_REC` | ● [RADIO 2026-09-29 fw 1.23.15] |

### Handles, names and counters

`Index` is a RAM handle assigned when data loads, invalid once `MonitorList DB_Counter` changes; the counter runs 0-65535 and wraps. ◐ [RC2 pp.19, 27] `4294967295` is the Full Database's Index, and also the radio's "unknown": in 60 reads a `Department` came with that Index and no `Name` 14 times. ◐ [RC2 p.17] ● [RADIO 2026-09-28 fw 1.23.15] Names are ASCII 0x20-0x7E, at most 64 characters. ◐ [RC2 p.27] `SAS` and `SAD` refer to a Sub Audio sheet printed only in V1.02. ◐ [RC200 pp.36-38]

## The mode and screen vocabulary

The spec's lists are examples, not enumerations; never write a fixed-list check against `Mode` or `V_Screen`. ≠ [RC2 pp.18-19] [RADIO 2026-09-29 fw 1.23.15]

| `Mode` | Documented | Measured or reported |
|---|---|---|
| Scan Mode | ◐ [RC2 p.19] | ● unchanged through a system or department hold [RADIO 2026-09-28 fw 1.23.15] |
| Scan Hold | ◐ [RC2 p.19] | ● a conventional channel hold [RADIO 2026-10-01 fw 1.23.15] |
| Trunk Scan, Trunk Scan Hold | ◐ [RC2 p.19] | ● a trunked channel hold goes to Trunk Scan Hold and back [RADIO 2026-09-28 fw 1.23.15] |
| Quick Search Hold | ◐ [RC2 p.19] | ● after `QSH` [RADIO 2026-10-01 fw 1.23.15] |
| Menu tree | ◐ [RC2 p.19] | ● any menu [RADIO 2026-09-28 fw 1.23.15] |
| Tone-Out, Custom Search, Quick Search, Service Scan, their Hold forms, Close Call, Close Call Only | ◐ [RC2 p.19] | not yet seen |
| Audio Replay | not listed | ● after the Replay key [RADIO 2026-09-29 fw 1.23.15] |
| Remote Mode | not listed | ◔ after `PRG` on an SDS150 [WEB github/readmes/albeebe_radiocli_research_protocol.md] |

`Trunk Scan Hold` is easy to mistake for an undocumented value, but it is on the mode page of every version. ◐ [RC2 p.19] [X36 p.19]

`V_Screen` lists twenty values on one page; the matrix adds `rf_power_plot` and `waterfall`, and the older specs `band_scope`. ◐ [RC2 pp.18-19] [RC001 p.18]

| `V_Screen` | When | How known |
|---|---|---|
| `menu_selection` | a menu is open; list, system, department and channel disappear | ● [RADIO 2026-09-28 fw 1.23.15] |
| `menu_input` | a digit key while scanning (Quick Key Navigation) | ● [RADIO 2026-09-28 fw 1.23.15] |
| `analyze` | a running analysis; the scan hierarchy disappears, through a pause too | ● [RADIO 2026-09-28 fw 1.23.15] |
| `analyze_system_status` | after `AST,SYSTEM_STATUS`, Mode still Trunk Scan | ● [RADIO 2026-09-29 fw 1.23.15] |
| `plain_text` | briefly after a command moves the radio; about 3 s settles it | ◔ [WEB github/readmes/albeebe_radiocli_research_oddities.md] |

A system, department or site hold leaves `Mode` alone and sets `Hold="On"` on that element, so read holds from the elements. ● [RADIO 2026-09-28 fw 1.23.15] Such a hold narrows the sweep without stopping it, so a changing channel does not mean the hold was released. ● [RADIO 2026-09-28 fw 1.23.15]

## Folding a document into a scan state

The data package carries the rules RadioFreq uses to reduce a document to one state; its service and its browser bridge import the same table. [data package scan-state.json] Apply them in order; the first match wins, and no match means unknown, never scanning.

| # | State | Matches | Basis |
|---|---|---|---|
| 1 | menu | Mode `Menu tree`; screen `menu_selection`, `menu_input`, `direct_entry` | ● a menu wins over a hold [RADIO 2026-09-28 fw 1.23.15] |
| 2 | analysis | screen `analyze`, `analyze_system_status`, `rf_power_plot`, `waterfall` | ● [RADIO 2026-09-28 fw 1.23.15] |
| 3 | replay | a `ReplayDescription` element | ◐ [RC2 p.26] |
| 4 | holding | Mode contains " hold" in any case, or any element has `Hold="On"` | ● [RADIO 2026-09-28 fw 1.23.15] |
| 5-7 | discovery, weather, tone-out | their screens, a `WxMode` element, Mode `Tone-Out` | ◐ [RC2 pp.18-19] |
| 8 | search | search, Close Call, reverse and repeater-find screens or modes | ◐ [RC2 pp.18-19] |
| 9 | scanning | screen `conventional_scan`, `trunk_scan`, `custom_with_scan`, `cchits_with_scan`; Mode Scan Mode, Service Scan, Trunk Scan | ◐ [RC2 pp.18-19] |

A hold names the most specific level held: channel, site, department, then system. [data package scan-state.json]

Menus and analyses stop reporting the list, system, department and site. A client may keep the last name of an element that has disappeared, flagged stale, but must never name an element still reported without a name: the radio moves within a database generation and reports the new object by Index alone. ● [RADIO 2026-09-28 fw 1.23.15] `Rssi="-999"` is the no-signal value and folds to absent. ● [RADIO 2026-09-29 fw 1.23.15] The undocumented [`PWR`](./commands/PWR.md) returns the same dBm figure with the frequency. ● [RADIO 2026-09-28 fw 1.23.15]

On the SDS150, `Mute` is the best key-up signal: it follows the carrier and flips with `Rssi`, while `Sig` lags about 170 ms. ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md]

## The screen: STS and GST

`STS` returns a form string, one text and one style field per line, then nine trailing fields. The form has 5 to 20 digits, one per line: `1` a large line of 24 characters, `0` a small one of 30. ◐ [RC2 pp.4-5] The SDS100 screen is 17 lines, and every form digit predicted its line's width. ● [RADIO 2026-09-28 fw 1.23.15]

In a style field a space is normal, `*` reverse video and `_` underline, one per character. ◐ [RC2 pp.4-5] A menu draws its title underlined and the cursor row reversed. ◐ [RC2 p.5] ◔ [RF docs/live/sds100-behavior.md] An all-space field arrives empty and a comma arrives as a tab. ◐ [RC2 p.11] Pad each field back to its width before indexing columns, because a highlight can run past the trimmed text. ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md]

### The nine STS trailing fields

| Source | Fields | How known |
|---|---|---|
| SDS specs | nine `RSV`; the V2.00 example ends `0,1,0,0,,,0,OFF,3` | ◐ [RC2 pp.4-5] |
| BCDx36HP spec, 2015 plan | seven `RSV`, `BK_COLOR`, `BK_DIMMER` | ◐ [X36 p.5] [PLAN017 p.4] |
| Uniden's RH-536HP client | `SQL` (open), `MUT`, `RSV`, `WAT` (weather alert), `LED_1`, `LED_2`, `SIG_LVL` (0-5), `BK_COLOR`, `BK_DIMMER` | ◔ [RH536 Form1.cs] |
| BCD396T | four fields: `SQL`, `MUT`, `BAT`, `WAT` | ◐ [BCD396T p.12] |

The client reads field 3 as reserved and fields 5 and 6 as LEDs; a decoder working from the BCD396T layout reads field 3 as battery low and 5 and 6 as empty. ≠ [RH536 Form1.cs] [WEB github/readmes/albeebe_radiocli_research_protocol.md] Fields 5 and 6 have been empty in every capture, so neither reading is confirmed. ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md]

### GST

`GST`, added in V1.02, returns the `STS` screen and then twelve fields; V2.00 named three that V1.02 left reserved. ◐ [RC2 p.2] [RC200 p.11] [RC2 pp.10-11]

| Field | Values |
|---|---|
| `MUTE` | named, no values given |
| `LED1` | alert LED: 0 off, 1 blue, 2 red, 3 magenta, 4 green, 5 cyan, 6 yellow, 7 white |
| `LED2` | battery-charge LED, same codes; SDS150 only |
| `WF_MODE` | 0 normal, 1 waterfall, 2 menu or direct entry |
| `FREQ`, `MOD`, `MF_POS` | marker frequency, modulation, marker position |
| `CF`, `LOWER`, `UPPER` | centre, lower, upper frequency; no format stated |
| `COLOR_MODE` | 0 colour, 1 black background, 2 white background |
| `FFT_SIZE` | FFT area: 0 25%, 1 50%, 2 75%, 3 100% |

All rows ◐ [RC2 p.11]. V2.00 presents `COLOR_MODE` as a waterfall field, but on an SDS150 that never opened the waterfall it followed the global colour setting. ≠ [RC2 p.11] [WEB github/readmes/albeebe_radiocli_research_protocol.md] No source has a `GST` reply from an SDS100. `GST` is not in the BCDx36HP list, where `STS` is the only screen read. ◐ [X36 p.3]

## The glyph map

Display text is Latin-1 bytes. Bytes in the control range and above 0x7F are icons defined by the SDS200 Font Data Specification, and the SDS100's bytes match the first of its two tables. ◐ [FONT pp.2-6] ● [RADIO 2026-09-29 fw 1.23.15] Glyph bytes never split a frame: 31 `STS` reads carrying them had no framing errors. ● [RADIO 2026-09-28 fw 1.23.15] A browser that decodes 0x80-0x9F as windows-1252 mangles them. ? inferred

| Bytes | Glyph | How known |
|---|---|---|
| `0x01`, `0x17`-`0x19` | filled cell; volume and squelch bar marks | ◐ [FONT p.2] ◔ [RF docs/live/sds100-behavior.md] |
| `0x02 0x03`; `0x14 0x15` | Func mark; narrow FM | ◐ [FONT p.2] ● [RADIO 2026-09-29 fw 1.23.15] |
| `0x1A 0x1B`, `0x1C 0x1D` | scan direction up, down | ◐ [FONT p.2] ● [RADIO 2026-09-29 fw 1.23.15] |
| `0x8B`-`0x90`; `0x92 0x93` | REC; Priority Channel | ◐ [FONT p.4] ● [RADIO 2026-09-29 fw 1.23.15] |
| `0x94`-`0x97`, `0x98`-`0x9B`, `0x9C`-`0x9F` | AVOID, T-Avoid, HOLD | ◐ [FONT p.4] ● AVOID [RADIO 2026-09-29 fw 1.23.15] |
| `0xA6`-`0xAD` | signal levels 1 to 5 | ◐ [FONT p.4] ● [RADIO 2026-09-29 fw 1.23.15] |
| `0xAE 0xAF` | active-channel indicator, or the top pair of the meter | ≠ [FONT p.4] ◔ [RF docs/live/sds100-behavior.md] |
| `0xD0`-`0xD8` | Close Call in the tables; the Func soft-key graphic on the SDS100 | ≠ [FONT p.5] [RADIO 2026-09-29 fw 1.23.15] |

`0x92 0x93` was first read as list arrows and corrected from the Font Data tables after a reverse-video P was seen on screen. ● [RADIO 2026-09-29 fw 1.23.15] All 256 bytes, with the character RadioFreq draws for each, are in the data package; the drawn characters are rendering choices, not Uniden's. [data package glyphs.json] The tables' own printing errors are on [Errata](./errata.md).
