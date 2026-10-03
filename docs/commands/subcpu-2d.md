# `-` — Sub-CPU: R840 register dump

Reads all 32 R840 tuner registers over I2C and prints them in hex, four per line.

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

### `-` (dump)

Effect: **read-only**

Reply: `REG[<n>],<hex>, REG[<n>],<hex>, REG[<n>],<hex>, REG[<n>],<hex>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `n` | int | required | register number 0-31, right-aligned in 2 columns |
| `hex` | string | required | 2 upper-case hex digits |

## Errata

- A May 2025 forum post listed '-' as 'Cycle LPF'; the poster corrected it to '+' in June 2025, and the firmware agrees: '-' only reads the registers.

## Notes

- Port: the SDS100 micro-USB port (USB1), a USB CDC serial device with VID 0x1965 and PID 0x0019, product string 'SDS100 Serial Port'. It answers only after the host has set line coding, which any terminal program does when it opens the port; the baud rate is irrelevant. There is no banner, prompt or echo, and reply lines end with CR only.
- Send single bytes with no CR. A byte that is not a command is dropped with no reply, so a client sees a timeout rather than ERR. The same command table is also fed by two board UARTs that the host cannot reach.
- Thirteen lower-case keys (o q w d r m z h l s t u v) are handled on the USB port only, before the shared table; h and l are also shared-table keys on the board UARTs, where they retune the NCO instead.
- Read from the sub-CPU firmware image 1.03.06 and cross-checked against 1.03.15 (handler identical); not yet tried on the radio. None of the 11 radio checks in the note has run.
- I2C reads only; safe. Take a dump before and after a change to see which registers it touched (radio checks 5 and 10).

## Sources

- RESEARCH hub/notes/subcpu-console.md (section 4b)
- RESEARCH hub/notes/subcpu-console.md (section 7)
- WEB radioreference-forums/found-more-serial-commands-488787-p1.html (2025 thread: the LPF key corrected from - to +)
