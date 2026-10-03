# `R` — Sub-CPU: tune the R840 to a value (sub 1.03.15)

On sub-CPU 1.03.15, R followed by four raw bytes retunes the R840 to that big-endian 32-bit value, in the same units as the presets. No reply.

| | |
|---|---|
| Protocol | subcpu |
| Status | undocumented |
| Confidence | inferred |
| Effect (worst form) | hazardous |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply | none expected |
| Reply classes seen | `none` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ? inferred | sub 1.03.15 only | Not in sub 1.03.06 (the owner's radio), where the byte is dropped silently |

## Forms

### `R<frequency>` (set)

Effect: **hazardous**

| Field | Shape | | Meaning |
|---|---|---|---|
| `frequency` | raw | required | big-endian unsigned 32-bit, same units as the presets (presumably kHz) |

- The next four bytes on the same port are taken as data even if they are command letters. The current standard is kept.

## History

- **sub 1.03.15**: Added, with X and Z; not in sub 1.03.06.

## Notes

- Port: the SDS100 micro-USB port (USB1), a USB CDC serial device with VID 0x1965 and PID 0x0019, product string 'SDS100 Serial Port'. It answers only after the host has set line coding, which any terminal program does when it opens the port; the baud rate is irrelevant. There is no banner, prompt or echo, and reply lines end with CR only.
- Send single bytes with no CR. A byte that is not a command is dropped with no reply, so a client sees a timeout rather than ERR. The same command table is also fed by two board UARTs that the host cannot reach.
- Thirteen lower-case keys (o q w d r m z h l s t u v) are handled on the USB port only, before the shared table; h and l are also shared-table keys on the board UARTs, where they retune the NCO instead.
- Read from the sub-CPU firmware image 1.03.06 and cross-checked against 1.03.15 (handler identical); not yet tried on the radio. None of the 11 radio checks in the note has run.
- Takes raw parameter bytes, like D, so a stray R swallows four keystrokes; after a stray R, send four harmless bytes.
- No undo key.
- Nothing is written to flash: all console state lives in RAM, in the R840 tuner registers and on one GPIO line, so a power cycle restores the boot state.
- The main CPU may re-send its own settings on the next channel or mode change and overwrite this change (inferred from the shared UART command table; untested, radio check 5).
- Radio check 11: confirm on a radio updated to sub 1.03.15.

## Sources

- RESEARCH hub/notes/subcpu-console.md (section 5a)
- RESEARCH hub/notes/subcpu-console.md (section 8)
