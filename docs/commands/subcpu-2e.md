# `.` — Sub-CPU: DSP block dump

Prints one block of DSP-chain statistics ending with the tuner frequency and standard, then clears the min/max/error accumulators.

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

### `.` (dump)

Effect: **read-only**

Reply: `ADC P-P, <raw>, <mv>mV\rCIC OUT   min,<min>,  max=<max>, err=<err>\rFIR1 OUT  min,<min>,  max=<max>, err=<err>\rFIR2 OUT  min,<min>,  max=<max>, err=<err>\rFFT_PEAK,<db>dB\rFFT_FREQ,<n>\rFIR2_Range,<n>, <db>dB\rNCO_Range,min=<min>, max=<max>, dif=<dif>\rNoise Squelch,<n>\rWindow,<n>\rIF=<frequency>, STD= <standard>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `raw` | int | required | ADC peak-to-peak, unsigned 16-bit |
| `mv` | decimal | required | raw x 400 / 4096 |
| `frequency` | int | required | R840 tuner frequency, presumably kHz; 265550 is preset 2 |
| `standard` | enum {R840_FM, R840_DVB_T2_1_7M} | required | R840_FM for standard 0x2F, R840_DVB_T2_1_7M for any other value: only an FM / not-FM indicator |

## Notes

- Port: the SDS100 micro-USB port (USB1), a USB CDC serial device with VID 0x1965 and PID 0x0019, product string 'SDS100 Serial Port'. It answers only after the host has set line coding, which any terminal program does when it opens the port; the baud rate is irrelevant. There is no banner, prompt or echo, and reply lines end with CR only.
- Send single bytes with no CR. A byte that is not a command is dropped with no reply, so a client sees a timeout rather than ERR. The same command table is also fed by two board UARTs that the host cannot reach.
- Thirteen lower-case keys (o q w d r m z h l s t u v) are handled on the USB port only, before the shared table; h and l are also shared-table keys on the board UARTs, where they retune the NCO instead.
- A forum post exercised this key on an SDS100 and described the result; the firmware reading agrees.
- A 2025 forum capture typed '.MDL.' and posted several of these blocks ending 'IF=265550, STD= R840_DVB_T2_1_7M'.
- After printing, the CIC, FIR1 and FIR2 min/max/err accumulators are zeroed, so each dump covers the interval since the previous one. No setting changes.

## Sources

- RESEARCH hub/notes/subcpu-console.md (section 4b)
- RESEARCH hub/notes/subcpu-console.md (section 7)
- WEB radioreference-forums/dual-serial-interfaces-488772-p1.html (2025 thread: the .MDL. capture, the / RSSI change, timeouts instead of ERR)
- RESEARCH hub/notes/web-serial-and-hidden.md (section 4)
