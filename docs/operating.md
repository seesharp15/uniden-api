# Operating the radio

The front panel, how a script presses it through `KEY`, and the commands that change mode, hold, avoid and toggle quick keys. Menus are on [Lists and menus](./lists-and-menus.md), the state to read back on [State and display](./state-and-display.md), and the wire rules on [Protocol](./protocol.md).

::: info How it is known
Each claim ends with a mark and its source. ● measured on the owner's radio (model, firmware, date) · ◐ documented by Uniden (document and page) · ◔ reported by a third party who tested it · ? inferred, untested · ≠ sources conflict (each side cited). The source keys are explained on [Sources](./sources.md).
:::

## KEY: the front panel over serial

`KEY,<code>,<mode>` answers `KEY,OK` ◐ [RC2 p.4], which proves only the field count ● [RADIO 2026-09-29 fw 1.23.15]. The SDS150 answers OK for codes it has no key for, and for any key under the program-mode keypad lock ◔ [WEB github/readmes/albeebe_radiocli_research_oddities.md] [WEB github/readmes/albeebe_radiocli_research_protocol.md]. Confirm every press with `STS` or `GSI`.

| Mode | Meaning | How known |
|---|---|---|
| `P` | Press | ◐ [RC2 p.25], the only mode any SDS or BCDx36HP document shows |
| `H`, `R` | Hold down, release | ◐ [BCD396T p.10]; Uniden's BCDx36HP client sends `H` on mouse-down and `R` on mouse-up ◔ [RH536 Form1.cs]; the SDS100 answers OK to `KEY,F,H` and `KEY,F,R`, effect unverified ● [RADIO 2026-09-28 fw 1.23.15] |
| `L` | Long press | ◐ [BCD396T p.10]; never tried on an SDS ? |

Several panel actions are long presses, such as Func then holding 4 for 3 s for global attenuation ◐ [MAN p.23]. Whether `L` or `H` then `R` performs them over serial is untested ?.

### Key codes

The key sheet has columns for the BCD536HP and the SDS100 only ◐ [RC2 p.37]. The SDS100 column below is what the owner's radio did while scanning ◔ [RF docs/live/sds100-behavior.md] unless another source is given.

| Code | SDS100 key | BCD536HP key | What it does on the SDS100 |
|---|---|---|---|
| `0`-`9` | digits | digits | Opens Quick Key Navigation (below); direct entry in hold modes ◐ [MAN p.23] |
| `A` | Soft key 1 | System | System hold on, then off, after a popup; leaves an analysis and resumes scanning ● [RESEARCH docs/keys-services.md] |
| `B` | Soft key 2 | Dept | Department hold; after Func, site hold |
| `C` | Soft key 3 | Channel | Channel hold on and off |
| `F` | Func | rotary knob | Lights Func for 4 s or until the next key ● [RADIO 2026-09-28 fw 1.23.15] |
| `M` | Menu | Menu | Opens the menu; in a menu, up one level |
| `E` | E / yes | E / yes | Enter, or Yes in a dialog ◐ [RC2 p.25] |
| `.` | . / no | . / no | No; deletes in a number entry |
| `<`, `>` | knob turn | knob turn | Scan direction (GSI `Dir` flips about 0.4 s later ● [RADIO 2026-09-28 fw 1.23.15]); in a menu, the cursor |
| `^` | knob push | knob push | Volume mode: a 15-cell bar replaces the bottom rows; another push, key or about 10 s ends it |
| `V` | Backlight | volume knob push | Backlight on and off (GSI `Backlight` 100 or 0) |
| `Y` | Replay | Replay | Audio replay, or a Nothing to Replay popup ● [RADIO 2026-09-29 fw 1.23.15] |
| `Z` | Zip | Zip | Country and ZIP code entry |
| `L` | Avoid | Avoid | Avoids the current channel; in a menu, leaves it ◐ [MAN p.31] |
| `Q`, `T` | none | squelch push, Service | No key on the SDS100 ◐ [RC2 p.37] |
| `R` | Range on the sheet | Range | ≠ the sheet lists it ◐ [RC2 p.37], the manual shows no Range key ◐ [MAN p.23], and it does nothing on the SDS150 ◔ [WEB github/readmes/albeebe_radiocli_research_oddities.md] |

No document maps the SDS200's keys; its Func is a press of the scroll control and it has separate volume and squelch knobs ◔ [MARKS SDS_100_200#keypad], so `V` and `Q` may differ ? inferred. On SDS200 firmware 1.26.01, sdsctl verified `KEY,A,P`, `KEY,B,P`, `KEY,F,P` then `KEY,B,P`, and `KEY,C,P` as the system, department, site and channel hold gestures ◔ [SDSCTL docs/daemon-runtime.md].

### Func

Func stays lit for 4 s on the SDS100, not the 3 s the manual gives ≠ [MAN p.23] ● [RADIO 2026-09-28 fw 1.23.15]. While lit, GSI shows `Property F="On"`; inside a menu the attribute is absent ● [RADIO 2026-09-28 fw 1.23.15]. To send a Func combination, send `KEY,F,P`, confirm `F="On"`, then send the second key inside the window ? inferred from those two measurements.

| Func then | Does | How known |
|---|---|---|
| knob push | Squelch mode, drawn like volume | ◔ [RF docs/live/sds100-behavior.md] |
| soft key 1 (`A`) | Cycles Close Call off, priority, do not disturb | ◔ [RF docs/live/sds100-behavior.md] |
| soft key 2 (`B`) | Site hold on and off | ◐ [MAN p.21] |
| `Y` | Starts or stops recording; stopping asks whether to save | ◐ [MAN p.20] ◔ [RF docs/live/sds100-behavior.md] |
| `Z` | Select Service, where `E` toggles a type | ◐ [MAN p.23] ◔ [RF docs/live/sds100-behavior.md] |
| `E` | ID Search on and off while scanning; Quick Search while holding | ◐ [MAN p.23] |
| `.` | Priority modes | ◐ [MAN p.19] |
| `V` (power) | Locks and unlocks the keypad | ◐ [MAN p.23] |
| `M` | The current mode's own menu (search, Close Call, weather, waterfall, tone-out) | ◔ [MARKS SDS_100_200#keypad] |
| `4` to `9`, `0` | Attenuator, dimmer, weather priority, IF exchange, repeater input, display mode, volume offset | ◐ [MAN p.23] |

The digit combinations change settings. Do not press them to explore ◔ [RF docs/live/sds100-behavior.md].

## Modes and how to change them

`JPM,<mode>,<index>` answers `JPM,OK` ◐ [RC2 p.8]:

| Mode | Index |
|---|---|
| `SCN_MODE` | Channel index; 4294967295 (printed `0xFFFFFFFF`) starts from the top |
| `CTM_MODE`, `QSH_MODE`, `CC_MODE`, `FTO_MODE`, `IREC_MODE` | Reserved (custom search, quick search, Close Call, tone-out, replay) |
| `WF_MODE` | Reserved; waterfall, added in V1.02 ◐ [RC200 p.8] |
| `WX_MODE` | `NORMAL`, `A_ONLY`, `SAME_1` to `SAME_5`, `ALL_FIPS` |
| `UREC_MODE` | Recording folder name |
| `TDIS_MODE`, `CDIS_MODE` | Discovery session name |

The token expansions are not spelled out ? inferred from the names [RC2 pp.8, 15]. Jumps to discovery or to weather alert answer `NG` when the clock is a temporary one, so check the RTC status `DTM` reports first ◐ [RC2 p.8]. The wire takes the scan index in decimal; Uniden's client sends `-1` ◔ [RH536 Form_PlayingSubWindows.cs]. `JPM,SCN_MODE,4294967295` released a hold on the SDS150 ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md].

`QSH,<frequency>` tunes one frequency in Quick Search Hold, in 100 Hz units: `QSH,1315500` gave 131.55 MHz ● [RADIO 2026-10-01 fw 1.23.15]. It is invalid in a menu, during direct entry and during quick save ◐ [RC2 p.4]. There is no modulation field, and the SDS100 chose `WFMB` in the airband where the band default is AM ≠ [RADIO 2026-10-01 fw 1.23.15] [MAN pp.55-56]. Quick Search has no menu item on the SDS100 ● [RADIO 2026-10-01 fw 1.23.15].

`JNT,<list tag>,<system tag>,<channel tag>` jumps by number tags ◐ [RC2 p.5], like the keypad's dotted tags and soft key 3 while holding ◐ [MAN p.30]. An unused tag over serial is untested.

Program mode (`PRG`) locks the keypad, and since `EPG` answers `ERR`, a power cycle is the only known way out ● [RADIO 2026-09-28 fw 1.23.15]; see [Protocol](./protocol.md) and [Hidden and debug](./hidden-and-debug.md). The mode strings the radio reports are on [State and display](./state-and-display.md).

## Popups and dialogs

A transient popup shows for 1 to 2 s; a dialog with buttons stays until a button is pressed ◐ [RC2 pp.24-25]. GSI lists each button with its key code, and the client answers with `KEY,<code>,P`. Uniden's example is the USB cable prompt, where `E` chooses mass storage and `.` the serial port ◐ [RC2 p.25] ◔ [MARKS SDS_100_200#usb cable].

On the SDS100, hold popups such as System Hold On last about 2 s and swallow a key pressed meanwhile. Pressing a toggle twice quickly does not undo it; wait about 3 s ◔ [RF docs/live/sds100-behavior.md]. `MSI` returns an empty document while a popup shows ● [RADIO 2026-09-29 fw 1.23.15]. On the SDS150 a duplicate-frequency popup blocks every command until a key answers it ◔ [WEB github/readmes/albeebe_radiocli_research_oddities.md].

## Quick keys

Favorites lists have quick keys 0-99, one per list. Systems have 0-99, shared, and departments and sites 0-99, shared ◐ [MAN p.29]. `FQK`, `SQK` and `DQK` read and write 100 positions each; `SQK` is scoped by a list quick key and `DQK` by a list and a system quick key, never by RAM index ◐ [RC2 pp.6-7].

| Digit | Read | Written |
|---|---|---|
| `0` | Quick key does not exist | Ignored: leave unchanged |
| `1` | Exists, disabled | Disable |
| `2` | Exists, enabled | Enable |

All rows ◐ [RC2 pp.6-7]. What the SDS100 really does:

- The spec prints the `SQK` and `DQK` replies with the scope keys in front; the SDS100 sent exactly 100 states alone ≠ [RC2 pp.6-7] [RADIO 2026-09-29 fw 1.23.15]. Take the last 100 fields.
- All three answer `NG` inside a menu and in program mode ● [RADIO 2026-09-29 fw 1.23.15] [RADIO 2026-09-28 fw 1.23.15].
- One `FQK` write did not change which lists were scanned, while Select Lists to Monitor did ≠ [RC2 p.6] [RADIO 2026-09-28 fw 1.23.15]. The manual says that menu does not change quick-key status and a list set to No cannot be enabled by quick key ◐ [MAN p.31], so they look like two separate states ? inferred.
- Toggles made on the radio are never pushed over serial; poll to see them ◔ [WEB radioreference-forums/sds100-protocol-docs-373083-p2.html].
- Uniden's BCDx36HP client writes `1` for on and `0` for off ◔ [RH536 RemoteCommand.cs]; on the SDS those mean disable and ignore ? inferred.

### Quick Key Navigation

A digit pressed while scanning opens Quick Key Navigation. GSI reports `Mode="Menu tree"` and `V_Screen="menu_input"`, and `MSI` answers `TypeError` ◔ [RF docs/live/sds100-behavior.md]. On the SDS100, `E` after a favorites list's quick key toggles that list; any other number is refused and the screen stays ◔ [RF docs/live/sds100-behavior.md]. The manual's dot forms also reach system and department keys: list.system.department, a leading dot for the current list, two dots for the current system ◐ [MAN p.29] ◔ [MARKS SDS_100_200#selecting_quick_keys]. Menu or Avoid leaves ◔ [MARKS SDS_100_200#selecting_quick_keys]. A toggle can start a list load that silences the radio for a minute or two ◔ [RF docs/live/sds100-behavior.md].

Startup keys 0-9 work by holding a digit while powering on: lists with that key go on, lists with another key go off ◐ [MAN p.30]. That needs a key held at power-on, out of reach of serial ? inferred.

## Holds, avoids and stepping

`HLD`, `NXT`, `PRV` and `AVD` take a target keyword and two options; `NXT` and `PRV` add a count of 1 to 8, and `AVD` a status ◐ [RC2 pp.5-7, 14]. The target sheet, all ◐ [RC2 p.14]:

| Targets | Hold and step | Avoid |
|---|---|---|
| `SYS`, `DEPT`, `SITE`, `CFREQ`, `TGID`, `CCHIT` | by index | by index |
| `STGID` (ID Search talkgroup) | talkgroup and site index | use `ATGID` |
| `WX`, `FTO` | channel index | no |
| `CC`, `QS_FREQ`, `RPTR_FREQ`, `SWS_FREQ`, `CS_FREQ` | frequency, or nothing for `CC` | use `AFREQ`; repeater frequencies cannot be avoided |
| `IREC_FILE`, `UREC_FILE` | file index | no |
| `ATGID`, `AFREQ`, `TRN_DISCOV`, `CNV_DISCOV` | no | talkgroup or frequency |
| `FL`, `SFREQ`, `CS_BANK`, `UREC_FOLDER` | no | no |

In Repeater Find, `HLD`, `NXT` and `PRV` cancel it instead. The virtual Unknown department of ID Search can be held and stepped with its parent system index, not avoided ◐ [RC2 p.14].

### Holds

`HLD` has no release form ◐ [RC2 p.7]. Release with the matching soft key (system `A`, department `B`, site Func then `B`, channel `C`) ◐ [MAN p.21] ◔ [RF docs/live/sds100-behavior.md], or by resuming the scan ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md].

The SDS100 needs both option fields even when the second is empty: `HLD,CFREQ,107` answered `ERR`, and `HLD,CFREQ,107,` held the channel ● [RADIO 2026-10-01 fw 1.23.15]. Uniden's BCDx36HP client drops an empty second option ◔ [RH536 RemoteCommand.cs], which the SDS100 would refuse ? inferred.

Read a hold from the elements, not the mode string. A system hold keeps `Mode="Scan Mode"` with `Hold="On"` on the system; a channel hold renames the mode to `Scan Hold` or, on a trunked system, `Trunk Scan Hold` ● [RADIO 2026-09-28 fw 1.23.15]. Engaging confirmed in 0.25 s and releasing a system hold took 2.06 s ● [RADIO 2026-09-28 fw 1.23.15]. A key release is not proof: once `KEY,B,P` left `Hold="On"` on the department ● [RADIO 2026-09-29 fw 1.23.15]. A crash reboot returns the radio to the state saved at its last normal power-down ◔ [WEB radioreference-forums/debug-file-strange-issue-374761-p1.html].

### Avoids

`AVD` status `1` is permanent, `2` temporary, `3` stops avoiding ◐ [RC2 p.7]. The request is printed without a comma before the status, but the sheet's own example has it ◐ [RC2 pp.7, 14]; without it the line is one field short, which the SDS100 refuses ? inferred from the `HLD` measurement. Search frequencies are avoided only through `AFREQ`, in 100 Hz units ◐ [RC2 p.14]. Temporary avoids clear at power-off and permanent ones stay ◐ [MAN p.20]. Read the result back from GSI or GLT ◐ [RC2 p.7].

### Stepping

`NXT` and `PRV` move by 1 to 8 ◐ [RC2 pp.5-6]; Uniden's client sends up to 16 ◔ [RH536 Form2.cs]. The sheet leaves the replay-file option blank, so stepping replay files is undefined ◐ [RC2 p.14].

## Rules for scripts

1. One process owns the port; see [Protocol](./protocol.md).
2. `OK` means the field count was right. Read the state back after every write ● [RADIO 2026-09-29 fw 1.23.15].
3. Know the state before pressing a key. In Quick Key Navigation or under a popup, keys mean something else ◔ [RF docs/live/sds100-behavior.md].
4. Never press Avoid, a Func digit, or a value you have not chosen just to see what happens; to observe an effect, choose the value already set ◔ [RF docs/live/sds100-behavior.md].
5. Wait about 3 s between presses of one toggle, and read `STS` at once or `GSI` 1.5 s later ◔ [RF docs/live/sds100-behavior.md].
6. Leave menus before `QSH`, `FQK`, `SQK`, `DQK` and `SVC`; inside a menu they are refused ◐ [RC2 p.4] ● [RADIO 2026-09-29 fw 1.23.15].
7. Expect a list toggle to silence the radio for a minute or two, and do not let one timeout close the link ◔ [RF docs/live/sds100-behavior.md].
8. Do not send `Func` then power: it locks the keypad for the person holding the radio ◐ [MAN p.23].
9. Do not record the See Scanner Information screen or the location entries; they show the serial number and the owner's position ◔ [RF docs/live/sds100-behavior.md].

Command pages: [KEY](./commands/KEY.md), [JPM](./commands/JPM.md), [QSH](./commands/QSH.md), [JNT](./commands/JNT.md), [HLD](./commands/HLD.md), [NXT](./commands/NXT.md), [PRV](./commands/PRV.md), [AVD](./commands/AVD.md), [FQK](./commands/FQK.md), [SQK](./commands/SQK.md), [DQK](./commands/DQK.md).
