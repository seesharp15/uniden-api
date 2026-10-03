# `(` — Sub-CPU: IF RSSI (changes two tuner bits)

Prints an IF RSSI value looked up from a 6-bit reading of the R840, but first sets register 0x08 bit 7 and clears register 0x0C bit 7 and never restores them.

| | |
|---|---|
| Protocol | subcpu |
| Status | undocumented |
| Confidence | inferred |
| Effect (worst form) | hazardous |
| Hazard | power-cycle-to-exit |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ? inferred | sub 1.03.06 and 1.03.15 (images) | In the command table of both images; not yet tried on the radio |

## Forms

### `(` (get)

Effect: **hazardous**

Reply: `IfRssi,<rssi>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `rssi` | int | required | table lookup on a 6-bit value read back from the tuner |

## Notes

- Port: the SDS100 micro-USB port (USB1), a USB CDC serial device with VID 0x1965 and PID 0x0019, product string 'SDS100 Serial Port'. It answers only after the host has set line coding, which any terminal program does when it opens the port; the baud rate is irrelevant. There is no banner, prompt or echo, and reply lines end with CR only.
- Send single bytes with no CR. A byte that is not a command is dropped with no reply, so a client sees a timeout rather than ERR. The same command table is also fed by two board UARTs that the host cannot reach.
- Thirteen lower-case keys (o q w d r m z h l s t u v) are handled on the USB port only, before the shared table; h and l are also shared-table keys on the board UARTs, where they retune the NCO instead.
- Read from the sub-CPU firmware image 1.03.06 and cross-checked against 1.03.15 (handler identical); not yet tried on the radio. None of the 11 radio checks in the note has run.
- The only print key with a lasting tuner side effect: R840 register 0x08 bit 7 is set to 1 and register 0x0C bit 7 to 0, with no key that puts them back.
- Nothing is written to flash: all console state lives in RAM, in the R840 tuner registers and on one GPIO line, so a power cycle restores the boot state.
- Radio check 10: take a register dump (-) before and after and see whether the two bits change and stay changed.

## Sources

- RESEARCH hub/notes/subcpu-console.md (section 4b)
- RESEARCH hub/notes/subcpu-console.md (section 6)
