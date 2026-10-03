# `?` — Sub-CPU: console gain counters

Prints the console's own cycle counters for the ^ * / gain keys, not the tuner's live gains.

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

### `?` (get)

Effect: **read-only**

Reply: `Manual LNAGain1,<lna1>, LNAGain2,<lna2>, MixerGain,<mixer>, ADC_P-P,<adc>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `lna1` | int | required | counter for ^: 0-31 manual, 32 auto |
| `lna2` | int | required | counter for *: 0-15 manual, 16 auto |
| `mixer` | int | required | counter for /: 0-15 manual, 16 auto |
| `adc` | int | required | firmware bug: repeats the MixerGain counter; the real ADC peak-to-peak value is never printed |

## Notes

- Port: the SDS100 micro-USB port (USB1), a USB CDC serial device with VID 0x1965 and PID 0x0019, product string 'SDS100 Serial Port'. It answers only after the host has set line coding, which any terminal program does when it opens the port; the baud rate is irrelevant. There is no banner, prompt or echo, and reply lines end with CR only.
- Send single bytes with no CR. A byte that is not a command is dropped with no reply, so a client sees a timeout rather than ERR. The same command table is also fed by two board UARTs that the host cannot reach.
- Thirteen lower-case keys (o q w d r m z h l s t u v) are handled on the USB port only, before the shared table; h and l are also shared-table keys on the board UARTs, where they retune the NCO instead.
- Read from the sub-CPU firmware image 1.03.06 and cross-checked against 1.03.15 (handler identical); not yet tried on the radio. None of the 11 radio checks in the note has run.
- 'Manual' is fixed text. At boot the reply reads 32, 16, 16, 16.
- For the tuner's real gains use ! or $.
- Radio check 4: confirm the boot reply and the ADC_P-P bug.

## Sources

- RESEARCH hub/notes/subcpu-console.md (section 4b)
- RESEARCH hub/notes/subcpu-console.md (section 8)
