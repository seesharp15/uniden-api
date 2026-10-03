# `D` — Sub-CPU: NCO offset (takes four raw bytes)

Captures the next four bytes on the port as a big-endian 32-bit value and recomputes the NCO; in test mode the value is added in Hz to the test NCO frequency, in normal mode the NCO is unchanged. No reply.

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
| SDS100 | ? inferred | sub 1.03.06 and 1.03.15 (images) | In the command table of both images; not yet tried on the radio |

## Forms

### `D<offset>` (set)

Effect: **hazardous**

| Field | Shape | | Meaning |
|---|---|---|---|
| `offset` | raw | required | big-endian signed 32-bit, Hz |

- The next four bytes on the same port become the value even if they are command letters.

## Notes

- Port: the SDS100 micro-USB port (USB1), a USB CDC serial device with VID 0x1965 and PID 0x0019, product string 'SDS100 Serial Port'. It answers only after the host has set line coding, which any terminal program does when it opens the port; the baud rate is irrelevant. There is no banner, prompt or echo, and reply lines end with CR only.
- Send single bytes with no CR. A byte that is not a command is dropped with no reply, so a client sees a timeout rather than ERR. The same command table is also fed by two board UARTs that the host cannot reach.
- Thirteen lower-case keys (o q w d r m z h l s t u v) are handled on the USB port only, before the shared table; h and l are also shared-table keys on the board UARTs, where they retune the NCO instead.
- Read from the sub-CPU firmware image 1.03.06 and cross-checked against 1.03.15 (handler identical); not yet tried on the radio. None of the 11 radio checks in the note has run.
- Typing D by accident swallows the next four keystrokes; after a stray D, send four harmless bytes. The hazard field has no value for this, so it is left null and the denylist flag carries the refusal.
- The D in the community's '.MDL.' sequence: it ate the L, the final dot and the next two bytes sent, which is why that sequence never entered test mode L.
- Undo: T recomputes the test NCO without the offset; S leaves test mode. On sub 1.03.15 the capture order is R, then D, then Z.
- Nothing is written to flash: all console state lives in RAM, in the R840 tuner registers and on one GPIO line, so a power cycle restores the boot state.

## Sources

- RESEARCH hub/notes/subcpu-console.md (section 2)
- RESEARCH hub/notes/subcpu-console.md (section 5d)
- RESEARCH hub/notes/subcpu-console.md (section 9)
