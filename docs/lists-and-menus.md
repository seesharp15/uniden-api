# Lists and menus

`GLT` lists the objects the radio has loaded. `MNU`, `MSI`, `MSV` and `MSB` drive its menus, the only documented route to most settings. Keys are on [Operating the radio](./operating.md), the state of an open menu on [State and display](./state-and-display.md), and the card files on [Files and the card](./files-and-card.md).

::: info How it is known
Each claim ends with a mark and its source. ● measured on the owner's radio (model, firmware, date) · ◐ documented by Uniden (document and page) · ◔ reported by a third party who tested it · ? inferred, untested · ≠ sources conflict (each side cited). The source keys are explained on [Sources](./sources.md).
:::

## GLT: what the radio has loaded

`GLT,<kind>` takes a parent index for the kinds that have one. The reply is a `GLT,<XML>,` line, an XML prolog and a `<GLT>` root with one element per record ◐ [RC2 pp.7, 16]. The fields have not changed since the 2015 BCDx36HP plan ◐ [PLAN017 pp.12-13] [RC2 p.15]. Every row below is ◐ [RC2 pp.14-15]; `FL` and `SITE` are also ● measured [RADIO 2026-09-28 fw 1.23.15]. The full dictionary is in the [data package xml/GLT.json].

| Kind | Lists | Parent index | Record fields |
|---|---|---|---|
| `FL` | Favorites lists | none | Index, Name, Monitor, Q_Key, N_Tag |
| `SYS` | Systems | favorites list | Index, MyId, Name, Avoid, Type, Q_Key, N_Tag |
| `DEPT` | Departments | system | Index, MyId, Name, Avoid, Q_Key |
| `SITE` | Sites | system | Index, MyId, Name, Avoid, Q_Key |
| `CFREQ` | Conventional channels | department | Index, MyId, Name, Avoid, Freq, Mod, SAS, SAL, SvcType, N_Tag |
| `TGID` | Talkgroups (ID Scan) | department | Index, MyId, Name, Avoid, TGID, Audio Type, SvcType, N_Tag |
| `SFREQ` | Site frequencies | site | Index, Freq |
| `AFREQ` | Avoided search frequencies | none | Freq, Avoid |
| `ATGID` | Avoided talkgroups (ID Search) | system | TGID, Avoid, index, Name, DeptName, DeptIndex |
| `FTO` | Fire tone-out channels | none | Index, Freq, Mod, Name, ToneA, ToneB |
| `CS_BANK` | Custom search banks | none | Index, Name, Lower, Upper, Mod, Step |
| `UREC` | Recording folders | none | Index, Name |
| `IREC_FILE` | Replay recordings | none | Index, Name, Time |
| `UREC_FILE` | Files in a folder | folder | Index, Name, Time |
| `TRN_DISCOV`, `CNV_DISCOV` | Discovery sessions | none | Name and the session settings (10 and 11 fields) |
| `WX`, `CCHIT`, `UREC_FOLDER` | Weather, Close Call hits, folders | none, department, none | no layout in any version |

Only `FL` appears in an example; other element names follow the kind tokens ? inferred from [RC2 p.16]. Do not demand the printed spellings `Audio Type`, lower-case `index` or `Logginig`, which no radio has confirmed ◐ [RC2 p.15]. The folder kind is `UREC` on one sheet and `UREC_FOLDER` on the other ◐ [RC2 pp.14-15]; Uniden's BCDx36HP client asks for `UREC_FOLDER` ◔ [RH536 Form_PlayMode_UserRec.cs].

### Four identifiers

| Identifier | What it is | Used by | How known |
|---|---|---|---|
| `Index` | RAM handle assigned when data loads | `GLT`, `HLD`, `AVD`, `NXT`, `PRV`, `MNU`, `JPM` | ◐ [RC2 pp.15, 27] |
| `N_Tag` | User number tag: lists and systems 0-99, channels 0-999 | `JNT` | ◐ [RC2 p.5] |
| `Q_Key` | Quick key 0-99, groups objects for scanning | `FQK`, `SQK`, `DQK` | ◐ [RC2 pp.6-7] |
| `MyId` | Links the object to its RadioReference record | read only | ◐ [RC2 p.27] |

An `Index` is invalid once ScannerInfo's 16-bit `DB_Counter` changes ◐ [RC2 pp.19, 27], so do not keep one across a reload, reconnect or reboot ? inferred from that rule. User-created objects have no `MyId` ◐ [RC2 p.27].

`GLT,FL` starts with two synthetic rows: Full Database at index 4294967295 and Search with Scan at 4261412864 (`0xFE000000`) ● [RADIO 2026-09-28 fw 1.23.15]. Uniden's examples give the full database the same index ◐ [RC2 p.17] [VSN p.3].

### Only what is loaded is listed

An index exists only for data in RAM ◐ [RC2 p.27]: a new favorites list did not appear in `GLT,FL` until scanning loaded it ● [RADIO 2026-10-01 fw 1.23.15]. Select Lists to Monitor (`MNU,MONITOR_LIST`) shows every list, and choosing a row turns it on or off ● [RADIO 2026-09-29 fw 1.23.15].

Sites are listed per system, so finding them all means asking every system ● [RADIO 2026-09-28 fw 1.23.15]. A conventional department asked for `TGID` returns an empty document ◔ [WEB github/readmes/albeebe_radiocli_research_oddities.md].

### Paging

The `Footer` element (`No` from 1, `EOT="1"` on the last page) is documented only for UDP on the SDS200 ◐ [VSN pp.3-4]. Over USB serial the radios differ:

| Radio | A long reply | How known |
|---|---|---|
| SDS100 1.23.15 | About fifty lists came back as five complete documents, each with its own header and `Footer`, `EOT="1"` only on the last. Pages held 7 to 12 records of up to about 1.1 KB, so bytes set the boundary | ● [RADIO 2026-10-01 fw 1.23.15] |
| SDS100 1.23.15 | One complete single-page reply carried `EOT="0"`; not re-checked | ● [RADIO 2026-09-28 fw 1.23.15] |
| SDS150 1.00.37 | Stops near 1 KB with `No="1" EOT="0"`; asking again returns the same part, and `GLT,CS_BANK,2` ignores the suffix | ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md] |

A client that stops at the first carriage return reads the rest as its next reply ● [RADIO 2026-10-01 fw 1.23.15]. Read until `EOT="1"` or a quiet line ? inferred from the table.

### Traps

- An unknown kind is not refused: `GLT,NOPE` returns the favorites lists ● [RADIO 2026-09-28 fw 1.23.15], on the SDS150 too ◔ [WEB github/readmes/albeebe_radiocli_research_oddities.md]. Check the element names.
- `GLT,SYS` on the full database index locked an SDS150 until a power cycle ◔ [WEB github/readmes/albeebe_radiocli.README.md]. Untested on the SDS100.
- `GLT,FL` answers in program mode, median 11.3 ms ● [RADIO 2026-09-28 fw 1.23.15].

## The menu commands

`MNU` opens a level, `MSI` reads it, `MSV` chooses or enters, and `MSB` goes back or leaves ◐ [RC2 pp.9-10]. They date from BCDx36HP specification V1.02 (July 2015) ◐ [X36 p.2].

### MNU: entry points

`MNU,<menu id>,<index>` answers `MNU,OK`. All rows ◐ [RC2 p.9]; `TOP` and `MONITOR_LIST` also ● [RADIO 2026-10-01 fw 1.23.15].

| Menu id | Index | Opens |
|---|---|---|
| `TOP` | none | Main menu |
| `MONITOR_LIST` | none | Select Lists to Monitor |
| `SCAN_SYSTEM`, `SCAN_DEPARTMENT`, `SCAN_SITE`, `SCAN_CHANNEL` | that object's index | Its menu |
| `SRCH_RANGE` | custom bank index | A custom search bank |
| `SRCH_OPT` | none | Search and Close Call options |
| `CC`, `CC_BAND` | none | Close Call, Close Call bands |
| `WX` | none | Weather operation |
| `FTO_CHANNEL` | tone-out channel index | A tone-out channel |
| `SETTINGS` | none | Settings |
| `BRDCST_SCREEN` | none | Broadcast screen |

An empty index field works on the SDS100 ● [RADIO 2026-10-01 fw 1.23.15]. No version has an entry for Analyze, Discovery, Waterfall, Display Options or location ◐ [RC2 p.9]. `MNU,NOPE` answers `MNU,OK` ● [RADIO 2026-09-28 fw 1.23.15], so read `MSI` afterwards and match the level by `Name`.

### MSI: the level on screen

`MSI` returns `MSI,<XML>,` and an `<MSI>` root with `Name` (title), `Index`, `MenuType`, `Value` (current setting) and `Selected`, which the sheet leaves undescribed ◐ [RC2 pp.10, 35]. The children, all ◐ [RC2 p.35]:

| MenuType | Child | Attributes | `MSV` sends |
|---|---|---|---|
| `TypeSelect` | `MenuItem` per row | Name, Index, Value | the item's Index |
| `TypeInput` | `MenuInput` | MaxLength 1-64, EnableKeys, AddedInformation | the text |
| `TypeLocation` | `MenuLocation` | MaxLength, EnableKeys, IsLatitude (`1` latitude) | not described |
| `TypeError` | `MenuErrorMsg` | Text, ScanButton | nothing |

The sheet never pairs a type with its child ? inferred from the names [RC2 p.35]. On the SDS100:

- Outside a menu, and in Quick Key Navigation, the reply is `MenuType="TypeError"` with a `Footer` and no `MenuErrorMsg`; under a popup it is empty ● [RADIO 2026-09-29 fw 1.23.15] ◔ [RF docs/live/sds100-behavior.md].
- The root `Index` is a firmware pointer, so match levels by `Name`. `Value` is the row under the cursor and `Selected` its index ◔ [RF docs/live/sds100-behavior.md].
- Item indexes are not row numbers: the main menu lists 0-7 then 9-15 ● [RADIO 2026-10-01 fw 1.23.15].

### Paging and truncation

The SDS100 returns at most 20 items with `<Footer No="1" EOT="0"/>` when more exist, and no request for a second page is known: move the cursor and read again ◔ [RF docs/live/sds100-behavior.md]. No MSI sheet mentions the `Footer` ◐ [RC2 p.35]. Whether the 20 are fixed or a window that follows the cursor is unmeasured.

The SDS150 truncates with no marker (20 of 50 layout areas, 26 of 147 colours), so a walk needs `MSI` for indexes and `STS` for the full list of entries ◔ [WEB github/readmes/albeebe_radiocli_research_oddities.md].

### Hidden items

Uniden marks some entries as hidden from MSI, among them Review Avoid, Discovery Run, Program SAME, Band Defaults, Analyze and Auto Locate ◐ [MT107 p.4]. On the SDS100 the main menu skips index 8 (Analyze), Settings skips 6 and 9, and Freq Avoids, Band Defaults, Restore Options and Edit Band Plan are on screen but not listed ● [RADIO 2026-09-29 fw 1.23.15] ◔ [RF docs/live/sds100-behavior.md]. With the cursor on a hidden entry, `MSI` reports it in `Value` and `Selected`, and `MSV` with its index still opens it ◔ [RF docs/live/sds100-behavior.md]. The SDS150 walk found twelve hidden entries ◔ [WEB github/readmes/albeebe_radiocli_research_menu-tree.md].

### MSV: choosing and entering

`MSV,<reserved>,<value>` answers `MSV,OK`. The value is an item index or the input text, and a comma in text is sent as a tab ◐ [RC2 p.10]. The reserved field is undefined; send it empty ◐ [RC2 p.10].

On the SDS100 `MSV` does what `E` would: a submenu opens, a value is taken and the menu returns to the parent with no popup, or an On/Off row flips ◔ [RF docs/live/sds100-behavior.md]. Toggle items such as Set FL Startup Key re-show the level with the value flipped ● [RADIO 2026-09-29 fw 1.23.15]. There is no cancel or commit step ◔ [RF docs/live/sds100-behavior.md].

On the SDS150 a duplicate-frequency popup is neither a menu nor transient, and every command goes unanswered until a key answers it ◔ [WEB github/readmes/albeebe_radiocli_research_oddities.md].

### Value lists and submenus look the same

Both are `TypeSelect`. A value list opens with the cursor on the current setting, the only mark of it, while a submenu opens on its first entry. Value lists hold values such as On or `2 sec`; submenus hold commands such as Set or Review ◔ [RF docs/live/sds100-behavior.md].

### Number and text entry

A number entry on the SDS100 ◔ [RF docs/live/sds100-behavior.md]:

```xml
<MSI ... MenuType="TypeInput" Value="2">
  <MenuInput MaxLength="3" EnableKeys="0123456789" AddedInformation="(sec)"/>
</MSI>
```

`Value` is the stored value, empty when unset. On the keypad the first digit replaces it, later digits append up to `MaxLength` from `EnableKeys`, the dot key deletes, `E` takes it and Menu cancels. `MSV,,<text>` sets the text directly ◔ [RF docs/live/sds100-behavior.md].

Names are ASCII 0x20 to 0x7E, at most 64 characters ◐ [RC2 p.27]. The `MSV` format for a location is undocumented ◐ [RC2 p.35].

### On/Off rows

Select Service Types and Select Lists to Monitor draw rows ending `:On`, `:Off` or `:---`, and each `MenuItem` has that `Value`. `E`, or `MSV` with the row's index, flips the row in place, and `MSI` then shows the new `Value` ● [RADIO 2026-09-29 fw 1.23.15]. A service type with no channels shows `---` and cannot be set ◐ [MAN p.28]. Once the Select Service level listed no items; `MSV,1` set `Selected` without moving the cursor, and two `E` presses toggled a row ● [RADIO 2026-09-29 fw 1.23.15].

### MSB: back and out

`MSB,<reserved>,` goes back one level, landing on the entry it came from; `MSB,<reserved>,RETURN_PREVOUS_MODE` leaves ◐ [RC2 p.10] ● [RADIO 2026-09-29 fw 1.23.15]. Keep the misspelling: the SDS100 leaves on it, and on the SDS150 the corrected spelling breaks the command ◔ [WEB github/readmes/albeebe_radiocli_research_oddities.md]. Leaving takes 0.22 to 0.26 s ● [RADIO 2026-09-29 fw 1.23.15]. On a "Press Any Key" screen `MSB` drops out of the menu entirely ● [RADIO 2026-09-29 fw 1.23.15], so send `KEY,.,P` first ◔ [RF docs/live/sds100-behavior.md]. On the panel, Menu goes up a level and Avoid leaves ◐ [MAN p.31], as does soft key 1 ◔ [RF docs/live/sds100-behavior.md].

### What an open menu blocks

GSI reports `Mode="Menu tree"` and `V_Screen="menu_selection"` ● [RADIO 2026-09-28 fw 1.23.15]. `FQK`, `SQK` and `DQK` answer `NG` and `SVC` answers `SVC,ERR` ● [RADIO 2026-09-29 fw 1.23.15]. `QSH` is invalid ◐ [RC2 p.4] and `PRG` answers `PRG,NG` ● [RADIO 2026-10-01 fw 1.23.15]. The radio has one menu state for every client, so a menu workflow needs one owner of the port ([Protocol](./protocol.md)).

## Timing traps

| Trap | What to do | How known |
|---|---|---|
| `MSI` can still describe the previous level right after a key | Wait until `Name` matches the screen title | ◔ [RF docs/live/sds100-behavior.md] |
| `GSI` lags the screen by about 1.5 s | Read `STS` first, `GSI` later | ◔ [RF docs/live/sds100-behavior.md] |
| A hold popup lasts about 2 s and swallows a key | Wait about 3 s between presses of one toggle | ◔ [RF docs/live/sds100-behavior.md] |
| Turning a list on can silence the radio for a minute or two; `MSV` answers only when the load ends, and an `MSB` meanwhile timed out at 3 s | Keep the link and poll `GSI` | ● [RADIO 2026-09-29 fw 1.23.15] |
| An unanswered command holds the port for its whole timeout | Give `MSV` a short window (506 ms in the owner's service) | ● [RADIO 2026-09-28 fw 1.23.15] |

How long a very large list takes to load is unmeasured by choice, because measuring it changes what the owner monitors ● [RESEARCH NEXT.md].

## The menu trees in the data package

| File | Model, firmware | Nodes | Built from | How known |
|---|---|---|---|---|
| `menus/SDS100-1.23.15.json` | SDS100, 1.23.15 | 470 | A recording of every level that reads safely, plus the manual and Mark's guide | ◔ [RF docs/live/sds100-behavior.md] [MAN p.31] |
| `menus/SDS150-1.00.37.json` | SDS150, 1.00.37 | 271 | A community walk that read every screen by `MSI` and `STS`, changing nothing | ◔ [WEB github/readmes/albeebe_radiocli_research_menu-tree.md] |
| `menus/BCD536HP-MT107.json` | BCD536HP, document V1.07 | 495 | Uniden's Menu Tree Specification; no radio read | ◐ [MT107 pp.1-27] |

Each node has a type such as `menu`, `value-list`, `number` or `onoff-row`, plus `hiddenFromMsi`, its `mnu` id, the `effect` of `E` and a `crawlSafe` flag. An `instance-list` level of the owner's own objects holds only an `{instance}` template, never a name [data package menus.json]. The SDS100 recording left unopened every entry that changes, deletes, creates or starts something ◔ [RF docs/live/sds100-behavior.md].

The main menus differ: the SDS100 and SDS150 have Waterfall, the SDS150 adds GPS, and the BCD536HP has Wi-Fi Setup and no Waterfall ● [RADIO 2026-10-01 fw 1.23.15] ◔ [WEB github/readmes/albeebe_radiocli_research_menu-tree.md] ◐ [MT107 p.5]. The SDS100 lists Set Filter in its search options, which the manual omits ● [RADIO 2026-10-01 fw 1.23.15] [MAN pp.33-34].

Command pages: [GLT](./commands/GLT.md), [MNU](./commands/MNU.md), [MSI](./commands/MSI.md), [MSV](./commands/MSV.md), [MSB](./commands/MSB.md).
