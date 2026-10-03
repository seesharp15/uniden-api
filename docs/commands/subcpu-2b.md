# `+` — Sub-CPU: cycle low-pass filter

Cycles the R840's low-pass filter: the standard's default, then widest to narrowest, then back to default, printing each step.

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

### `+` (cycle)

Effect: **setting**

Reply: `Default LPF, <code>`

Reply: `Widest LPF, <code>`

Reply: `LPF, <code>`

Reply: `Narrowest LPF, <code>`

- Four-state cycle on reg 0x0A's low nibble: Default (re-applies the standard's defaults) -> Widest (0) -> 1 -> 2 ... 14 -> Narrowest (15) -> Default. <code> is the filter code 0-15.

## Errata

- A May 2025 forum post gave '-' for Cycle LPF; the poster corrected it to '+' in June 2025, which matches the firmware.

## Notes

- Port: the SDS100 micro-USB port (USB1), a USB CDC serial device with VID 0x1965 and PID 0x0019, product string 'SDS100 Serial Port'. It answers only after the host has set line coding, which any terminal program does when it opens the port; the baud rate is irrelevant. There is no banner, prompt or echo, and reply lines end with CR only.
- Send single bytes with no CR. A byte that is not a command is dropped with no reply, so a client sees a timeout rather than ERR. The same command table is also fed by two board UARTs that the host cannot reach.
- Thirteen lower-case keys (o q w d r m z h l s t u v) are handled on the USB port only, before the shared table; h and l are also shared-table keys on the board UARTs, where they retune the NCO instead.
- A forum post exercised this key on an SDS100 and described the result; the firmware reading agrees.
- Undo: cycle round to Default. The cycle state resets to 'Default next' whenever the standard's defaults are re-applied, for example by a retune.
- On sub 1.03.15, Z widens every standard's default LPF.
- Nothing shows on the radio's display.
- Nothing is written to flash: all console state lives in RAM, in the R840 tuner registers and on one GPIO line, so a power cycle restores the boot state.
- The main CPU may re-send its own settings on the next channel or mode change and overwrite this change (inferred from the shared UART command table; untested, radio check 5).

## Sources

- RESEARCH hub/notes/subcpu-console.md (section 5c)
- RESEARCH hub/notes/subcpu-console.md (section 9)
- WEB radioreference-forums/found-more-serial-commands-488787-p1.html (2025 thread: the LPF key corrected from - to +)
- WEB radioreference-forums/dual-serial-interfaces-488772-p1.html (2025 thread: the .MDL. capture, the / RSSI change, timeouts instead of ERR)
- RESEARCH hub/notes/web-serial-and-hidden.md (section 4)
