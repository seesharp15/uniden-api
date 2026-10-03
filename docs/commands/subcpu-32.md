# `2` — Sub-CPU: tuner preset 2 (265550)

Retunes the R840 tuner to the fixed preset 265550 (presumably kHz), keeping the current standard. No reply.

| | |
|---|---|
| Protocol | subcpu |
| Status | undocumented |
| Confidence | inferred |
| Effect (worst form) | setting |
| Reply | none expected |
| Reply classes seen | `none` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ? inferred | sub 1.03.06 and 1.03.15 (images) | In the command table of both images; not yet tried on the radio |

## Forms

### `2` (set)

Effect: **setting**

- Tunes to 265550; also clears and then sets the tune-valid flag. The code keeps no previous frequency, so there is no undo key.

## Notes

- Port: the SDS100 micro-USB port (USB1), a USB CDC serial device with VID 0x1965 and PID 0x0019, product string 'SDS100 Serial Port'. It answers only after the host has set line coding, which any terminal program does when it opens the port; the baud rate is irrelevant. There is no banner, prompt or echo, and reply lines end with CR only.
- Send single bytes with no CR. A byte that is not a command is dropped with no reply, so a client sees a timeout rather than ERR. The same command table is also fed by two board UARTs that the host cannot reach.
- Thirteen lower-case keys (o q w d r m z h l s t u v) are handled on the USB port only, before the shared table; h and l are also shared-table keys on the board UARTs, where they retune the NCO instead.
- Read from the sub-CPU firmware image 1.03.06 and cross-checked against 1.03.15 (handler identical); not yet tried on the radio. None of the 11 radio checks in the note has run.
- Units are presumably kHz: Rafael tuner drivers take kHz, and the community's '.' capture showed IF=265550, which is preset 2.
- Nothing is written to flash: all console state lives in RAM, in the R840 tuner registers and on one GPIO line, so a power cycle restores the boot state.
- The main CPU may re-send its own settings on the next channel or mode change and overwrite this change (inferred from the shared UART command table; untested, radio check 5).
- Radio check 7: read IF= in each band and mode to learn which presets the radio uses in normal operation, and to confirm the units.
- One of twelve preset keys: 0-9, a and b.

## Sources

- RESEARCH hub/notes/subcpu-console.md (section 5a)
- RESEARCH hub/notes/subcpu-console.md (section 9)
- WEB radioreference-forums/dual-serial-interfaces-488772-p1.html (2025 thread: the .MDL. capture, the / RSSI change, timeouts instead of ERR)
