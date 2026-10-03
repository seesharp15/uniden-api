# `` — Sub-CPU: gain ladder level 15 (byte 0x8F)

Non-printing byte 0x8F sets gain ladder level 15 across the tuner's LNA, mixer and VGA stages in one step. No reply.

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

### `` (set)

Effect: **setting**

- level 15: LNA1 manual 31 (reg 0x05 <- 0x9F), LNA2 auto (reg 0x1A <- 0), mixer manual 10, VGA manual 4.

## Notes

- Port: the SDS100 micro-USB port (USB1), a USB CDC serial device with VID 0x1965 and PID 0x0019, product string 'SDS100 Serial Port'. It answers only after the host has set line coding, which any terminal program does when it opens the port; the baud rate is irrelevant. There is no banner, prompt or echo, and reply lines end with CR only.
- Send single bytes with no CR. A byte that is not a command is dropped with no reply, so a client sees a timeout rather than ERR. The same command table is also fed by two board UARTs that the host cannot reach.
- Thirteen lower-case keys (o q w d r m z h l s t u v) are handled on the USB port only, before the shared table; h and l are also shared-table keys on the board UARTs, where they retune the NCO instead.
- Read from the sub-CPU firmware image 1.03.06 and cross-checked against 1.03.15 (handler identical); not yet tried on the radio. None of the 11 radio checks in the note has run.
- One of seventeen bytes 0x80-0x90 (level = byte - 0x80). They are not typeable, so they look like machine commands, probably sent by the main CPU over a board UART (inferred).
- Undo: @ to AUTO and # cycled to Auto(Pin) restore the auto states.
- Nothing is written to flash: all console state lives in RAM, in the R840 tuner registers and on one GPIO line, so a power cycle restores the boot state.
- The main CPU may re-send its own settings on the next channel or mode change and overwrite this change (inferred from the shared UART command table; untested, radio check 5).

## Sources

- RESEARCH hub/notes/subcpu-console.md (section 5c)
