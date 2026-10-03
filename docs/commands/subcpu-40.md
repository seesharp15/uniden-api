# `@` — Sub-CPU: toggle RF gain mode

Toggles the tuner's RF gain mode between AUTO and MANUAL and prints the new mode.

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

### `@` (toggle)

Effect: **setting**

Reply: `RF_GainMode,MANUAL`

Reply: `RF_GainMode,AUTO`

- MANUAL sets the manual bits and writes back the gains just read from the tuner. AUTO sets LNA1 auto (reg 0x05 bit 7 = 0), LNA2 auto (reg 0x1A bit 4 = 0) and mixer auto (reg 0x07 bit 4 = 1); the VGA is not touched.

## Notes

- Port: the SDS100 micro-USB port (USB1), a USB CDC serial device with VID 0x1965 and PID 0x0019, product string 'SDS100 Serial Port'. It answers only after the host has set line coding, which any terminal program does when it opens the port; the baud rate is irrelevant. There is no banner, prompt or echo, and reply lines end with CR only.
- Send single bytes with no CR. A byte that is not a command is dropped with no reply, so a client sees a timeout rather than ERR. The same command table is also fed by two board UARTs that the host cannot reach.
- Thirteen lower-case keys (o q w d r m z h l s t u v) are handled on the USB port only, before the shared table; h and l are also shared-table keys on the board UARTs, where they retune the NCO instead.
- A forum post exercised this key on an SDS100 and described the result; the firmware reading agrees.
- Reported in 2018 as toggling RF gain mode Auto/Manual, with Auto the default.
- Boot state AUTO. A manual step of ^, * or / also sets the mode to MANUAL. Undo: press @ again; going to AUTO also puts LNA1, LNA2 and mixer back on auto, but not the VGA (#).
- Nothing shows on the radio's display; the new state is printed only on the console.
- Nothing is written to flash: all console state lives in RAM, in the R840 tuner registers and on one GPIO line, so a power cycle restores the boot state.
- The main CPU may re-send its own settings on the next channel or mode change and overwrite this change (inferred from the shared UART command table; untested, radio check 5).
- Radio check 5 uses this family of keys to see whether the main CPU re-sends its settings.

## Sources

- RESEARCH hub/notes/subcpu-console.md (section 5c)
- RESEARCH hub/notes/subcpu-console.md (section 9)
- WEB radioreference-forums/mystery-usb1-port-372168-p1.html (2018 thread: the dump letters and the gain keys)
- RESEARCH hub/notes/web-serial-and-hidden.md (section 4)
