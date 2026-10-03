# `O` — Sub-CPU: FFT length flag 1

Sets the FFT-length flag to 1, which selects 512 points (with test parameter B = 0; 1024 otherwise) at the next DSP re-initialisation. No reply.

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

### `O` (set)

Effect: **setting**

- Flag = 1; boot value 1. Takes effect at the next DSP re-initialisation (S, T, E to L).

## Notes

- Port: the SDS100 micro-USB port (USB1), a USB CDC serial device with VID 0x1965 and PID 0x0019, product string 'SDS100 Serial Port'. It answers only after the host has set line coding, which any terminal program does when it opens the port; the baud rate is irrelevant. There is no banner, prompt or echo, and reply lines end with CR only.
- Send single bytes with no CR. A byte that is not a command is dropped with no reply, so a client sees a timeout rather than ERR. The same command table is also fed by two board UARTs that the host cannot reach.
- Thirteen lower-case keys (o q w d r m z h l s t u v) are handled on the USB port only, before the shared table; h and l are also shared-table keys on the board UARTs, where they retune the NCO instead.
- Read from the sub-CPU firmware image 1.03.06 and cross-checked against 1.03.15 (handler identical); not yet tried on the radio. None of the 11 radio checks in the note has run.
- Undo: O (the boot value). The l dump's line count follows the FFT length.
- Nothing is written to flash: all console state lives in RAM, in the R840 tuner registers and on one GPIO line, so a power cycle restores the boot state.

## Sources

- RESEARCH hub/notes/subcpu-console.md (section 5d)
