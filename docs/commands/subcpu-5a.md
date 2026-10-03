# `Z` — Sub-CPU: LPF widening offset (sub 1.03.15)

On sub-CPU 1.03.15, Z followed by one raw byte widens every standard's default low-pass filter by 4 codes (byte not 0) or restores it (byte 0). No reply.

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

### `Z<flag>` (set)

Effect: **setting**

| Field | Shape | | Meaning |
|---|---|---|---|
| `flag` | raw | required | 0x00 = offset 0; any other value = offset 4 |

- The offset is subtracted from each standard's default LPF code (floor 2) and applied at once through the standard-defaults routine. The next byte on the same port is taken as data even if it is a command letter.

## History

- **sub 1.03.15**: Added, with R and X; not in sub 1.03.06.

## Notes

- Port: the SDS100 micro-USB port (USB1), a USB CDC serial device with VID 0x1965 and PID 0x0019, product string 'SDS100 Serial Port'. It answers only after the host has set line coding, which any terminal program does when it opens the port; the baud rate is irrelevant. There is no banner, prompt or echo, and reply lines end with CR only.
- Send single bytes with no CR. A byte that is not a command is dropped with no reply, so a client sees a timeout rather than ERR. The same command table is also fed by two board UARTs that the host cannot reach.
- Thirteen lower-case keys (o q w d r m z h l s t u v) are handled on the USB port only, before the shared table; h and l are also shared-table keys on the board UARTs, where they retune the NCO instead.
- Read from the sub-CPU firmware image 1.03.06 and cross-checked against 1.03.15 (handler identical); not yet tried on the radio. None of the 11 radio checks in the note has run.
- Undo: Z then 0x00.
- Nothing is written to flash: all console state lives in RAM, in the R840 tuner registers and on one GPIO line, so a power cycle restores the boot state.
- The main CPU may re-send its own settings on the next channel or mode change and overwrite this change (inferred from the shared UART command table; untested, radio check 5).
- Radio check 11: confirm on a radio updated to sub 1.03.15.

## Sources

- RESEARCH hub/notes/subcpu-console.md (section 5c)
- RESEARCH hub/notes/subcpu-console.md (section 8)
