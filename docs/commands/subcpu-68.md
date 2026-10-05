# `h` — Sub-CPU: dump h tables (USB) or NCO 2.400 MHz profile 0 (UART)

On the USB port, prints two tables of value pairs (128 lines tagged H, then 16 tagged h). On the board UARTs the same byte sets the DSP NCO to 2.400 MHz with tuner standard 0x2F and IF profile 0.

| | |
|---|---|
| Protocol | subcpu |
| Status | undocumented |
| Confidence | conflicting |
| Effect (worst form) | setting |
| Reply classes seen | `data`, `none` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◔ reported | sub 1.03.06 and 1.03.15 (images); forum reports on unstated firmware | In the command table of both images and seen working by forum users; not yet tried on the owner's radio |

## Forms

### `h` (usb-dump)

Effect: **read-only**

Reply: `H, <a>, <b>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `a` | int | required |  |
| `b` | int | required |  |

Reply: `h, <a>, <b>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `a` | int | required |  |
| `b` | int | required |  |

- USB port: the byte never reaches the shared table, so nothing is retuned.

### `h` (uart-nco)

Effect: **setting**

- Board UARTs only, not reachable from the host: NCO 2.400 MHz at a 6.144 MHz sample rate, R840 standard 0x2F stored for the next tune, IF/filter profile 0. No reply.
- Nothing is written to flash: all console state lives in RAM, in the R840 tuner registers and on one GPIO line, so a power cycle restores the boot state.
- The main CPU may re-send its own settings on the next channel or mode change and overwrite this change (inferred from the shared UART command table; untested, radio check 5).

## Notes

- Port: the SDS100 micro-USB port (USB1), a USB CDC serial device with VID 0x1965 and PID 0x0019, product string 'SDS100 Serial Port'. It answers only after the host has set line coding, which any terminal program does when it opens the port; the baud rate is irrelevant. There is no banner, prompt or echo, and reply lines end with CR only.
- Send single bytes with no CR. A byte that is not a command is dropped with no reply, so a client sees a timeout rather than ERR. The same command table is also fed by two board UARTs that the host cannot reach.
- Thirteen lower-case keys (o q w d r m z h l s t u v) are handled on the USB port only, before the shared table; h and l are also shared-table keys on the board UARTs, where they retune the NCO instead.
- USB port only. On the board UARTs this byte does not reach the dump code.
- What the buffer holds is not known; radio check 8 is to capture it with a known carrier on frequency.
- The USB dump is community-reported; the UART retune form is read from the firmware only, which is why the record's confidence is inferred.
- The scanner-manager wiki (SUB 1.03.15, from its own decompile and live tests) calls it a streaming 'H, %ld, %ld' monitor. That differs from the reading here; both are kept until a capture settles it.

## Sources

- RESEARCH hub/notes/subcpu-console.md (section 2)
- RESEARCH hub/notes/subcpu-console.md (section 4a)
- RESEARCH hub/notes/subcpu-console.md (section 5a)
- WEB radioreference-forums/mystery-usb1-port-372168-p1.html (2018 thread: the dump letters and the gain keys)
- RESEARCH hub/notes/web-serial-and-hidden.md (section 4)
- WEB github/disturbedkh_scanner-manager_wiki/RE-Serial-Protocol.md (scanner-manager wiki (fetched 2026-10-04; SDS100 MAIN 1.26.01, SUB 1.03.15))
