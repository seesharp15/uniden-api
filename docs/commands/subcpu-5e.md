# `^` — Sub-CPU: cycle LNA gain 1

Steps the R840's LNA gain 1 through its manual levels and Auto, and prints the new level.

| | |
|---|---|
| Protocol | subcpu |
| Status | undocumented |
| Confidence | reported |
| Effect (worst form) | setting |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◔ reported | sub 1.03.06 and 1.03.15 (images); forum reports on unstated firmware | In the command table of both images and seen working by forum users; not yet tried on the owner's radio |

## Forms

### `^` (cycle)

Effect: **setting**

Reply: `LNAGain1,<level>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `level` | int 0–31 | required |  |

Reply: `LNAGain1,Auto`

- Counter 0-32: 0-31 manual (reg 0x0F <- 0x94, reg 0x05 <- 0x80\|n); 32 = auto (reg 0x0F <- 0x9C, reg 0x05 <- 0x09, then the @ AUTO routine). Manual steps set the @ mode flag to MANUAL.

## Notes

- Port: the SDS100 micro-USB port (USB1), a USB CDC serial device with VID 0x1965 and PID 0x0019, product string 'SDS100 Serial Port'. It answers only after the host has set line coding, which any terminal program does when it opens the port; the baud rate is irrelevant. There is no banner, prompt or echo, and reply lines end with CR only.
- Send single bytes with no CR. A byte that is not a command is dropped with no reply, so a client sees a timeout rather than ERR. The same command table is also fed by two board UARTs that the host cannot reach.
- Thirteen lower-case keys (o q w d r m z h l s t u v) are handled on the USB port only, before the shared table; h and l are also shared-table keys on the board UARTs, where they retune the NCO instead.
- A forum post exercised this key on an SDS100 and described the result; the firmware reading agrees.
- Reported in 2018 as cycling the LNA gain 1 settings, with Auto the default.
- At boot the counter sits on Auto (32), so the first press jumps to manual 0, the lowest gain, not one step up. Undo: 33 presses from boot, or @ once.
- Nothing shows on the radio's display; the new state is printed only on the console. ? prints this counter; ! and $ read the tuner's real gains.
- Nothing is written to flash: all console state lives in RAM, in the R840 tuner registers and on one GPIO line, so a power cycle restores the boot state.
- The main CPU may re-send its own settings on the next channel or mode change and overwrite this change (inferred from the shared UART command table; untested, radio check 5).

## Sources

- RESEARCH hub/notes/subcpu-console.md (section 5c)
- RESEARCH hub/notes/subcpu-console.md (section 9)
- WEB radioreference-forums/mystery-usb1-port-372168-p1.html (2018 thread: the dump letters and the gain keys)
- RESEARCH hub/notes/web-serial-and-hidden.md (section 4)
