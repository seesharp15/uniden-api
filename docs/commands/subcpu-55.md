# `U` — Sub-CPU: flash checksum

Prints a 16-bit byte sum over the sub-CPU's 1 MiB of flash; this is the build tag in the firmware header and the second checksum on the radio's test-mode screen.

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

### `U` (get)

Effect: **read-only**

Reply: `U<sum>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `sum` | string | required | 4 upper-case hex digits: D6BE on 1.03.06, 5C42 on 1.03.15 |

## Notes

- Port: the SDS100 micro-USB port (USB1), a USB CDC serial device with VID 0x1965 and PID 0x0019, product string 'SDS100 Serial Port'. It answers only after the host has set line coding, which any terminal program does when it opens the port; the baud rate is irrelevant. There is no banner, prompt or echo, and reply lines end with CR only.
- Send single bytes with no CR. A byte that is not a command is dropped with no reply, so a client sees a timeout rather than ERR. The same command table is also fed by two board UARTs that the host cannot reach.
- Thirteen lower-case keys (o q w d r m z h l s t u v) are handled on the USB port only, before the shared table; h and l are also shared-table keys on the board UARTs, where they retune the NCO instead.
- Read from the sub-CPU firmware image 1.03.06 and cross-checked against 1.03.15 (handler identical); not yet tried on the radio. None of the 11 radio checks in the note has run.
- Slow: it sums 1 MiB before answering.
- The sum covers the image payload (file offset 0x80 to the end) followed by 0xFF fill to 1 MiB; a script reproduces both header tags exactly.
- Radio check 2: confirm the reply matches the D6BE shown by TST,1 next to Sub 1.03.06.
- The scanner-manager wiki (SUB 1.03.15, from its own decompile and live tests) calls it a special binary path, not fully decompiled.

## Sources

- RESEARCH hub/notes/subcpu-console.md (section 1)
- RESEARCH hub/notes/subcpu-console.md (section 4b)
- RESEARCH firmware.md (sub-CPU image container and checksum)
- WEB github/disturbedkh_scanner-manager_wiki/RE-Serial-Protocol.md (scanner-manager wiki (fetched 2026-10-04; SDS100 MAIN 1.26.01, SUB 1.03.15))
