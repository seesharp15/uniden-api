# BCD396T (legacy ancestor)

The BCD396T is a 2004 handheld whose remote command section, §7.13 of its Operation Specification, is the oldest Uniden protocol document in the sources [BCD396T p.7]. It is on this site as the family's design: what the reply classes mean, how program mode was meant to work, and what earlier versions of commands still in use looked like. It is not evidence of what an SDS radio does; where this page says what the SDS100 does, that is measured on the SDS100 [RESEARCH legacy/bcd396t.md].

This page restates protocol facts in its own words. It does not reproduce the document or its value tables. No BCD396T has been measured for this project. Marks and source keys are explained on the [model index](./index.md).

## Link and identity

| Item | Value | Mark | Source |
|---|---|---|---|
| Baud | 9600, 19200, 38400, 57600 or 115200 | documented | [BCD396T p.7] |
| Framing | 8 data bits, no parity, 1 stop bit, no flow control, ASCII | documented | [BCD396T p.7] |
| Line end | CR only | documented | [BCD396T p.7] |
| `MDL` reply | `MDL,BCD396T` | documented | [BCD396T p.14] |
| `VER` reply | a version string of the form `VR1.00` | documented | [BCD396T p.14] |
| Ports, USB identity, firmware history | not in the sources | unknown | [RESEARCH legacy/bcd396t.md] |

The SDS specifications never state serial settings; the family default of 115200, 8-N-1 and no flow control is this document's. *Documented* [BCD396T p.7] [RESEARCH legacy/bcd396t.md].

## General rules

The document sets rules for every command [BCD396T pp.7-8]. *Documented* unless marked.

1. **One command at a time.** Wait for the reply before sending the next; there are no transaction IDs.
2. **Memory access needs program mode,** entered with `PRG` and left with `EPG`.
3. **Four error replies:** `ERR` for a format or value error; `NG` when the command is invalid at this time; `FER` for a framing error; `ORER` for an overrun.
4. **An empty field in a set** leaves that parameter unchanged.
5. **Any format error aborts the whole set.**
6. **Index values** are handles into the radio's memory, from 1 to about 7,600; `-1` means none, no more, or out of memory.
7. **Frequencies** are 8 digits with no decimal point, in 100 Hz units.
8. **A name set to all spaces** reverts to its default.

How the SDS100 compares:

- **Rule 5 is broken.** `VOL` with one unreadable value answered `VOL,OK` and set the volume to 0. The SDS100 checks only the number of fields. *Measured* [RADIO 2026-09-29, fw 1.23.15].
- **Rule 4 is untested** on the SDS100. *Unknown* [RESEARCH legacy/bcd396t.md].
- **`NG` keeps its meaning.** `DIR`, `FTX`, `FRX` and `FPR` answer `NG` outside program mode, and `FQK` answers `NG` inside it. *Measured* [RADIO 2026-09-28, fw 1.23.15].
- **`FER` and `ORER` were never seen.** A 257-byte command gave no reply and a 258-byte one gave `ERR`. *Measured* [RADIO 2026-09-29, fw 1.23.15].
- **The SDS adds reply forms** this document lacks: `CMD,ERR`, which echoes the command name, and the HomePatrol tab layer [RESEARCH README.md].
- **Rule 6 survives.** The SDS's unknown-index value `4294967295` is `-1` read as an unsigned 32-bit number. *Inferred* [RESEARCH legacy/bcd396t.md].
- **Rule 7 survives with a decimal point.** SDS frequencies keep 100 Hz units, but `GLG` now prints them with a point. *Inferred* [RESEARCH legacy/bcd396t.md].

## Program mode

- `PRG` answers `PRG,OK`, or `PRG,NG` in Menu Mode, during direct entry or during Quick Save. *Documented* [BCD396T p.15].
- In program mode the screen shows "Remote Mode" and "Keypad Lock", and only the Power and Function keys work. *Documented* [BCD396T p.15].
- `EPG` answers `EPG,OK` and leaves program mode into Scan Hold. *Documented* [BCD396T p.15].
- **48 of the 63 commands** work only in program mode: all system settings, all scan settings, and every search, Close Call, weather, tone-out and contrast command. **The other 15** work in either mode: `GID`, `KEY`, `POF`, `QSH`, `STS`, `GLG`, `MDL`, `VER`, `PRG`, `EPG`, `VOL`, `SQL`, `P25`, `WIN` and `BAV`. *Documented* [BCD396T pp.7-9] [RESEARCH legacy/bcd396t.md].

**What the SDS kept:** `PRG` locks the SDS100's keypad and is refused inside a menu with `PRG,NG`, as here. But `EPG` answers bare `ERR`, so only a power cycle leaves program mode. *Measured* [RADIO 2026-09-28, fw 1.23.15] [RADIO 2026-10-01, fw 1.23.15]. The same Remote Mode screen was seen on an SDS100 running 1.03.01 and on an SDS150. *Reported* [RESEARCH README.md] [WEB github/readmes/albeebe_radiocli_research_protocol.md]. On the x36 line, firmware 1.10.02 fixed the remote `EPG` command, so the exit existed there. *Documented* [WEB uniden-info/BCD436HPFirmwareUpdate.html].

## The memory model

The radio's programmed database is a pool of about 7,600 fixed-size blocks. Each system, group, channel, talkgroup or trunk frequency takes one block, and its index is that block's number. Blocks are chained as doubly linked lists: systems, then groups under each system, then channels under each group. Commands allocate a block and return its index, free blocks, step forward and back along a chain, count free blocks and clear the whole pool. *Documented* [BCD396T pp.16-28] [RESEARCH legacy/bcd396t.md].

The SDS line replaces this with files on the card and `GLT`, whose handles are again transient and assigned by the radio. That fits the whole indexed-memory family being gone from the SDS100. *Inferred* [RESEARCH legacy/bcd396t.md].

## Commands

The document defines 63 commands. 50 exist only here; 13 names survive into the SDS line [data package commands.json].

| Group | Count | On the SDS100 1.23.15 | Mark | Source |
|---|---|---|---|---|
| Legacy-only (`BLT`, `CLR`, `CSY`, `SIN`, `GIN`, `CIN`, `FWD`, `REV`, `RMB`, `MEM` and the rest) | 50 | 49 answer bare `ERR`; `P25` never sent | measured | [RADIO 2026-09-28, fw 1.23.15] |
| Kept and working (`GLG`, `KEY`, `MDL`, `PRG`, `QSH`, `SQL`, `STS`, `VER`, `VOL`, `WIN`) | 10 | answer | measured | [RADIO 2026-09-28, fw 1.23.15] [RADIO 2026-10-01, fw 1.23.15] |
| Kept, documented only (`POF`) | 1 | never sent | documented | [RC2 p.12] |
| Kept, absent (`EPG`, `SGP`) | 2 | bare `ERR` | measured | [RADIO 2026-09-28, fw 1.23.15] |

- **Gone, not blocked.** A command blocked by mode should answer `NG`, so a bare `ERR` suggests the command is gone. `DCH` and `CLR` answered bare `ERR` even inside program mode. *Measured* [RADIO 2026-09-28, fw 1.23.15] [RESEARCH legacy/bcd396t.md].
- **`P25` was never tried,** because the SDS100 command walk sent letters only. *Unknown* [RESEARCH legacy/bcd396t.md].
- **Destructive commands:** `CLR` clears all memory in about 10 s; `DSY`, `DGR` and `DCH` delete. Never send them without a backup. *Documented* [BCD396T p.16] [data package commands.json CLR].
- **`BAV` and `WIN`** are marked for test mode. *Documented* [BCD396T p.36]. `TST` may be how the SDS enters that mode. *Inferred* [RESEARCH legacy/bcd396t.md].

**How the kept commands changed:**

| Command | BCD396T | SDS100 | Source |
|---|---|---|---|
| [`KEY`](../commands/KEY.md) | Four modes: press, long press, hold until release, release | SDS documents only press; `KEY,F,H` and `KEY,F,R` answer `KEY,OK` | [BCD396T p.10] [RC2 p.25] [RADIO 2026-09-28, fw 1.23.15] |
| [`STS`](../commands/STS.md) | Up to 8 lines of 16 characters; a four-field tail of squelch, mute, battery and weather | 17 lines of 24 or 30 characters; a nine-field tail | [BCD396T p.12] [RESEARCH ../NEXT.md] |
| [`GLG`](../commands/GLG.md) | 9 fields | 12 fields; three added after mute; frequency printed with a point | [BCD396T p.14] [data package commands.json GLG] |
| [`WIN`](../commands/WIN.md) | A/D value and frequency, a test command | the same shape | [BCD396T p.36] [data package commands.json WIN] |
| [`VOL`](../commands/VOL.md), [`SQL`](../commands/SQL.md) | 0-15; set answers `VOL,OK` | 0-15 on handhelds; out-of-range values accepted | [BCD396T p.35] [RC2 pp.12-13] |
| [`QSH`](../commands/QSH.md) | Refused in a menu, direct entry or Quick Save | different fields | [BCD396T p.11] [RC2 p.4] |
| [`POF`](../commands/POF.md) | No command accepted afterwards | documented again in V2.00 | [BCD396T p.11] [RC2 p.12] |

The `STS` style characters match across both: space is normal, `*` is reversed and `_` is underlined. *Documented* [BCD396T p.12]; *measured* for the empty all-normal style on the SDS100 [RESEARCH legacy/bcd396t.md].

## Value ranges

| Quantity | Value | Mark | Source |
|---|---|---|---|
| Volume | 0 off, 1-15 | documented | [BCD396T p.35] |
| Squelch | 0 open to 15 closed | documented | [BCD396T p.35] |
| Index handles | 1 to about 7,600; `-1` for none | documented | [BCD396T pp.7-8] |
| Search steps | in 10 Hz units, unlike frequencies | documented | [RESEARCH legacy/bcd396t.md] |

## Menu tree and display

There is no BCD396T menu tree in the data package, and the protocol has no menu commands [data package menus.json]. The display is up to 8 lines of 16 characters. *Documented* [BCD396T p.12].

## Measured on hardware vs read from a document

- **Measured:** nothing on a BCD396T. Only the SDS100's answers to these commands, above.
- **Read from the document:** everything else on this page [BCD396T pp.7-36].
- **What the document does not cover:** case sensitivity, `CMD,ERR`, the HomePatrol tab layer, and the undocumented SDS commands `PST`, `PWR`, `ESN`, `ALV`, `MSM`, the file commands, `SUS` and `UDP` [RESEARCH legacy/bcd396t.md].
