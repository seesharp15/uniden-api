# Sources

Every claim in this knowledge base ends with a mark and a source key. This page explains both. It lists each key, what the source is, where it can be found and whether you can read it yourself.

The command pages under [Commands](./commands/index.md) and the data package in `src/data/` use the same keys.

::: info How it is known
Each claim ends with a mark and its source. ● measured on the owner's radio (model, firmware, date) · ◐ documented by Uniden (document and page) · ◔ reported by a third party who tested it · ? inferred, untested · ≠ sources conflict (each side cited). The source keys are explained on this page.
:::

## The marks

| Mark | Name | What it takes |
|---|---|---|
| ● | measured | Seen on the project owner's SDS100, with the bytes sent and received, the firmware and the date, in this project's own captures. RadioFreq's notes do not count, although they were made on the same radio: they are cited as reported until this project repeats the measurement. |
| ◐ | documented | A named Uniden document or Uniden web page says it, with a page or path. |
| ◔ | reported | A third party tested it on their own hardware and said so: a guide author, a forum post, another open-source project, or what Uniden's own client software does. RadioFreq's notes are marked this way too: they were made on the same SDS100, but they record what was seen rather than the bytes. |
| ? | inferred | A reasonable reading from names, reply shapes or the older protocol family. Nobody has tested it. |
| ≠ | conflicting | The sources disagree. Each side is cited, and the text says which one the library follows. |

A mark describes how the fact is known, not how important it is. A documented fact can be wrong: the [Errata](./errata.md) page lists where Uniden's documents and the radios disagree. A measured fact holds for the model and firmware it names and no further. "Untested" means nobody has tried it, not that it failed.

## How a citation is written

A citation is the key followed by a locator, in square brackets.

| Form | Example | Locator |
|---|---|---|
| Document page | `[RC2 p.12]`, `[FS2 pp.20-21]` | The page of the PDF |
| Measurement | `[RADIO 2026-09-29 fw 1.23.15]` | Date and main-CPU firmware |
| Web capture | `[WEB radioreference-forums/...]` | Path of the saved copy, named after the site |
| Guide section | `[MARKS SDS_100_200#Using Analyze]` | The guide and its section anchor |
| Code or notes | `[SDSCTL docs/supported-models.md]`, `[RH536 Form1.cs]` | File inside the project |
| Research note | `[RESEARCH undocumented-commands.md]` | File in the private research notes |
| Data | `[data package enums.json]` | File under `src/data/` in this repository |

Several citations side by side mean each one supports the claim. A ≠ claim cites each side.

## Uniden's documents

All of these are Uniden's work and under Uniden's copyright. This site paraphrases them, quotes at most a few words, and never redistributes them. Where Uniden publishes a document, read it there.

| Key | Document | Version and date | Where Uniden publishes it |
|---|---|---|---|
| `RC2` | SDS Series Remote Command Specification | V2.00, 2025-07-07 | Attached to the SDS150 firmware update page on Uniden's info site |
| `RC200` | SDS200 Remote Command Specification | V1.02, 2023-12-22 | Attached to the SDS200 firmware update page; an SDS100 copy of V1.02 is on the SDS100 page |
| `RC001` | SDS100 Remote Command Specification | V0.01, 2018 | Inside the SDS100 protocol documents archive on the SDS100 firmware update page |
| `X36` | BCDx36HP Remote Command Specification | V1.05, revision dated 2017-11-13 | Attached to the BCD536HP firmware update page, beside V1.03 |
| `MT107` | BCDx36HP Menu Tree Specification | V1.07, 2017-12-01 | Attached to the BCD536HP firmware update page |
| `PLAN017` | BCD436HP/536HP Remote Command Plan | v0.17, 2015-01-26, preliminary | Attached to the BCD536HP firmware update page |
| `HP1` | HomePatrol-1 Remote Control Specification | V2.05, undated copy | Not found on Uniden's site; mirrored in the Bearcatter project on GitHub |
| `BCD396T` | BCD396T Operation Specification, section 7.13 Remote Command | 2003-2004 | Not found on Uniden's site; its licence restricts it to personal use, so only facts are taken from it, for lineage |
| `FS2` | SDS Series File Specification | V2.00, latest revision 2025-11-27 | Attached to the SDS150 firmware update page |
| `FS108` | SDSx00 File Specification | V1.08, latest revision 2025-10-16 | Attached to the SDS200 firmware update page |
| `FS103` | SDSx00 File Specification | V1.03, 2019-01-18 | Attached to the SDS200 firmware update page |
| `FS001` | SDS100 File Specification, a spreadsheet | V0.01, 2018 | Inside the SDS100 protocol documents archive |
| `FONT` | SDS200 Font Data | V1.00, 2018-08-02 | Attached to the SDS200 firmware update page |
| `VSN` | SDS200 Virtual Serial on Network Specification | V1.00, latest revision 2019-01-23 | Attached to the SDS200 firmware update page |
| `RTSP` | SDS200 RTSP audio document | Undated | Attached to the SDS200 firmware update page |
| `MAN` | SDS100 Owner's Manual | 2024 edition | Uniden's manual download site |

Page numbers are PDF pages, not the numbers printed on the page. For the BCD396T document the PDF pages run 7 to 37 and the printed pages 186 to 216.

The owner's manuals of the other models, Uniden's waterfall supplements and Uniden's WAV file layout note are cited by path under `WEB`. Uniden's own web pages, such as the firmware change logs on its info site and its support articles, are also cited under `WEB`. They carry ◐, because Uniden wrote them.

### Uniden's client software

| Key | Source | Licence | How it is used |
|---|---|---|---|
| `RH536` | RH-536HP mkII, Uniden's remote-head client for the BCD536HP, as source code | Uniden copyright, attached to the BCD536HP firmware update page | Facts only, marked ◔: which commands it sends, how often, and how it names fields the specifications leave reserved. No code is copied. |

## Third-party sources

| Key | Source | Public | Licence |
|---|---|---|---|
| `MARKS` | Mark's Scanners "Easier to Read" guides to the SDS100/200, the BCD436HP/536HP and the HomePatrol, plus the guides to Sentinel and the programming worksheets, at new.marksscanners.com | Yes | The author's copyright; paraphrased |
| `SDSCTL` | sdsctl, published as the Python package `sds200` version 0.30.0, at github.com/stevenboyd78/sdsctl: a client for the SDS200 and SDS100 with documented measurements and test fixtures | Yes | MIT |
| `HPERC` | HPe-rc 0.9.6, a remote control for the HomePatrol-1 with the Extreme upgrade, at hp.xoynq.com | Yes | ISC; facts only |
| `WEB` | Saved copies of public web pages: RadioReference forum threads and wiki pages, GitHub projects and their protocol notes, ProScan's guides, and Uniden's info and support pages | Yes, at their original addresses | Each site's own terms; paraphrased |

A forum post counts as ◔ when its author says they tried it on a named radio.

## Measurements and private notes

These are the project's own sources. They cannot be read directly, because they hold the owner's serial number, location and programming. Every measured claim on this site gives the bytes, so it can be checked on another radio.

| Key | Source | What it holds |
|---|---|---|
| `RADIO` | The project owner's SDS100, main-CPU firmware 1.23.15 and sub-CPU firmware 1.03.06, over USB serial, September and October 2026 | Wire sends and replies, round-trip times, menu walks |
| `RF` | Notes made while building RadioFreq's demo radio on the same SDS100: key and menu behavior notes, the menu map and a recording of screens. Not a source of truth for this project; always cited as reported (◔) | Keys, popups, menu behavior and timing on firmware 1.23.15, pending repetition here |
| `RESEARCH` | The project's research notes: the undocumented-command catalog, the command walk, the sub-CPU console table read from the firmware images, the file-format notes, the hardware hand-off log, the owner's console notes, and older community command lists | Analyses and syntheses. A note's own sources are cited instead wherever the note names them. |

The notes are kept in a private workshop because they sit beside material that cannot be published. The facts drawn from them are published here with their bytes and dates.

## The data package

`[data package <file>]` points at the machine-readable files in `src/data/` of this repository. They are published and can be read directly.

| File | What it holds |
|---|---|
| `commands.json` | Every command: forms, fields, replies, effect class, per-model availability, measurements, errata, sources |
| `enums.json` | Keys, list kinds, hold and navigation targets, menu entry points, analysis modes, service types, error codes, status tails |
| `scan-state.json` | The rules that fold a GSI reply into a scan state |
| `glyphs.json` | Display bytes mapped to drawable characters, from `FONT` and captures |
| `models.json` | Per model: USB identity, ports, transports, ranges, display geometry, firmware |
| `menus/*.json` | The SDS100 menu tree on firmware 1.23.15, the BCD536HP tree from `MT107`, the SDS150 tree on 1.00.37 |
| `xml/*.json` | The XML documents: `ScannerInfo` for GSI and PSI, `MSI`, `GLT`, `AST`, `DirInfo` |

Every record in the data package carries its own sources in the same key and locator form. The data is built from the same research as these pages. When a page and a record disagree, the record is the one the library uses, and the disagreement is a bug to report.

## What is never cited

**Sentinel's internals.** Nothing is published that could only come from the inner workings of Uniden's Sentinel programming software, and nothing of that kind is used to fill a gap. Where it would be the only source for a fact, the fact is left out or marked untested. Sentinel's behavior as Mark's Scanners guides describe it is a different source, and it is cited as `MARKS`.

**Owner data.** No serial number, location, postal code, coordinates, or name of the owner's lists, systems, sites, departments, channels or talkgroups appears anywhere. Examples use placeholders such as `Example List`. Measured replies are scrubbed of those fields before they are quoted.

**Vendor files.** No Uniden PDF, firmware image, card file or software is in this repository. The release check refuses PDFs and files named or shaped like card files.

## Disclaimer

This is an unofficial project. It is not affiliated with, endorsed by or supported by Uniden. Uniden, Bearcat, HomePatrol, Sentinel and the model names are trademarks of their owners, used here only to identify the hardware.
