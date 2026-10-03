# `X` — Sub-CPU: reset DSP tracking state (sub 1.03.15)

On sub-CPU 1.03.15, resets a few DSP tracking variables, including the seventh field of the unsolicited status line. No reply.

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
| SDS100 | ? inferred | sub 1.03.15 only | Not in sub 1.03.06 (the owner's radio), where the byte is dropped silently |

## Forms

### `X` (reset)

Effect: **setting**

- Four bytes <- 0, four bytes <- 0xFF, the status-line field <- 0xFF and one more word <- 0.

## History

- **sub 1.03.15**: Added, with R and Z; not in sub 1.03.06.

## Notes

- Port: the SDS100 micro-USB port (USB1), a USB CDC serial device with VID 0x1965 and PID 0x0019, product string 'SDS100 Serial Port'. It answers only after the host has set line coding, which any terminal program does when it opens the port; the baud rate is irrelevant. There is no banner, prompt or echo, and reply lines end with CR only.
- Send single bytes with no CR. A byte that is not a command is dropped with no reply, so a client sees a timeout rather than ERR. The same command table is also fed by two board UARTs that the host cannot reach.
- Thirteen lower-case keys (o q w d r m z h l s t u v) are handled on the USB port only, before the shared table; h and l are also shared-table keys on the board UARTs, where they retune the NCO instead.
- Read from the sub-CPU firmware image 1.03.06 and cross-checked against 1.03.15 (handler identical); not yet tried on the radio. None of the 11 radio checks in the note has run.
- Measurement state that re-accumulates on its own (inferred), so no undo is needed.
- Nothing is written to flash: all console state lives in RAM, in the R840 tuner registers and on one GPIO line, so a power cycle restores the boot state.
- Radio check 11: confirm on a radio updated to sub 1.03.15.

## Sources

- RESEARCH hub/notes/subcpu-console.md (section 5d)
- RESEARCH hub/notes/subcpu-console.md (section 8)
