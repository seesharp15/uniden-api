# `M` — Sub-CPU: model name

Prints the sub-CPU's own model name, SDS100-SUB.

| | |
|---|---|
| Protocol | subcpu |
| Status | undocumented |
| Confidence | inferred |
| Effect (worst form) | read-only |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ? inferred | sub 1.03.06 and 1.03.15 (images) | In the command table of both images; not yet tried on the radio |

## Forms

### `M` (get)

Effect: **read-only**

Reply: `SDS100-SUB`

## Notes

- Port: the SDS100 micro-USB port (USB1), a USB CDC serial device with VID 0x1965 and PID 0x0019, product string 'SDS100 Serial Port'. It answers only after the host has set line coding, which any terminal program does when it opens the port; the baud rate is irrelevant. There is no banner, prompt or echo, and reply lines end with CR only.
- Send single bytes with no CR. A byte that is not a command is dropped with no reply, so a client sees a timeout rather than ERR. The same command table is also fed by two board UARTs that the host cannot reach.
- Thirteen lower-case keys (o q w d r m z h l s t u v) are handled on the USB port only, before the shared table; h and l are also shared-table keys on the board UARTs, where they retune the NCO instead.
- Read from the sub-CPU firmware image 1.03.06 and cross-checked against 1.03.15 (handler identical); not yet tried on the radio. None of the 11 radio checks in the note has run.
- The M in the community's '.MDL.' sequence, which is really three keys: '.' (DSP dump), 'M' (this) and 'D' (which then swallows the next four bytes, including the L and the final dot). The forum capture shows only the dump output, so this reply has not been seen.
- Different from the main port's MDL, which answers with the radio model.
- Radio check 2: confirm the reply.

## Sources

- RESEARCH hub/notes/subcpu-console.md (section 4b)
- RESEARCH hub/notes/subcpu-console.md (section 9)
- WEB radioreference-forums/dual-serial-interfaces-488772-p1.html (2025 thread: the .MDL. capture, the / RSSI change, timeouts instead of ERR)
