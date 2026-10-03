# `S` — Sub-CPU: leave test mode

Leaves test mode and restores normal receive: the saved tuner standard, the normal ADC timing and the 6.144 MHz NCO, then re-initialises the DSP. No reply.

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

### `S` (exit)

Effect: **setting**

- Clears the test flag and sets A = B = 0, restores the saved R840 standard, retunes at the current frequency, sets the ADC match value back to 5, sets the NCO to its current frequency at 6.144 MHz, re-initialises the DSP and restarts the ADC.

## Notes

- Port: the SDS100 micro-USB port (USB1), a USB CDC serial device with VID 0x1965 and PID 0x0019, product string 'SDS100 Serial Port'. It answers only after the host has set line coding, which any terminal program does when it opens the port; the baud rate is irrelevant. There is no banner, prompt or echo, and reply lines end with CR only.
- Send single bytes with no CR. A byte that is not a command is dropped with no reply, so a client sees a timeout rather than ERR. The same command table is also fed by two board UARTs that the host cannot reach.
- Thirteen lower-case keys (o q w d r m z h l s t u v) are handled on the USB port only, before the shared table; h and l are also shared-table keys on the board UARTs, where they retune the NCO instead.
- Read from the sub-CPU firmware image 1.03.06 and cross-checked against 1.03.15 (handler identical); not yet tried on the radio. None of the 11 radio checks in the note has run.
- This is the undo for E G H I J K L T and for the D offset; it is the recovery key, not a hazard. The DSP re-initialisation also applies the O/Q FFT length and stops t/u streaming.
- Not the unsolicited status line that begins with S on the board UART1; that is output, not a key.
- Nothing is written to flash: all console state lives in RAM, in the R840 tuner registers and on one GPIO line, so a power cycle restores the boot state.

## Sources

- RESEARCH hub/notes/subcpu-console.md (section 5d)
- RESEARCH hub/notes/subcpu-console.md (section 6)
