# `m` — Sub-CPU: dump DSP buffer m

Prints 512 lines: 128 values from a DSP buffer, then 384 zero lines.

| | |
|---|---|
| Protocol | subcpu |
| Status | undocumented |
| Confidence | reported |
| Effect (worst form) | read-only |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◔ reported | sub 1.03.06 and 1.03.15 (images); forum reports on unstated firmware | In the command table of both images and seen working by forum users; not yet tried on the owner's radio |

## Forms

### `m` (dump)

Effect: **read-only**

Reply: `<value>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `value` | int | required |  |

## Notes

- Port: the SDS100 micro-USB port (USB1), a USB CDC serial device with VID 0x1965 and PID 0x0019, product string 'SDS100 Serial Port'. It answers only after the host has set line coding, which any terminal program does when it opens the port; the baud rate is irrelevant. There is no banner, prompt or echo, and reply lines end with CR only.
- Send single bytes with no CR. A byte that is not a command is dropped with no reply, so a client sees a timeout rather than ERR. The same command table is also fed by two board UARTs that the host cannot reach.
- Thirteen lower-case keys (o q w d r m z h l s t u v) are handled on the USB port only, before the shared table; h and l are also shared-table keys on the board UARTs, where they retune the NCO instead.
- USB port only. On the board UARTs this byte does not reach the dump code.
- What the buffer holds is not known; radio check 8 is to capture it with a known carrier on frequency.
- A forum post exercised this key on an SDS100 and described the result; the firmware reading agrees.
- A 2025 forum capture labelled 'MDL' (128 signed values followed by a long run of zero lines) has this key's shape.
- The scanner-manager wiki (SUB 1.03.15, from its own decompile and live tests) calls it FFT magnitude.

## Sources

- RESEARCH hub/notes/subcpu-console.md (section 4a)
- RESEARCH hub/notes/subcpu-console.md (section 9)
- WEB radioreference-forums/mystery-usb1-port-372168-p1.html (2018 thread: the dump letters and the gain keys)
- WEB radioreference-forums/dual-serial-interfaces-488772-p1.html (2025 thread: the .MDL. capture, the / RSSI change, timeouts instead of ERR)
- RESEARCH hub/notes/web-serial-and-hidden.md (section 4)
- WEB github/disturbedkh_scanner-manager_wiki/RE-Serial-Protocol.md (scanner-manager wiki (fetched 2026-10-04; SDS100 MAIN 1.26.01, SUB 1.03.15))
