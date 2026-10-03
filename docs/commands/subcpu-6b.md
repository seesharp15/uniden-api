# `k` — Sub-CPU: NCO profile k

Sets the DSP NCO frequency to 2.160 MHz, stores an R840 standard for the next tune and selects IF/filter profile 2. No reply.

| | |
|---|---|
| Protocol | subcpu |
| Status | undocumented |
| Confidence | inferred |
| Effect (worst form) | setting |
| Reply | none expected |
| Reply classes seen | `none` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ? inferred | sub 1.03.06 and 1.03.15 (images) | In the command table of both images; not yet tried on the radio |

## Forms

### `k` (set)

Effect: **setting**

- NCO 2.160 MHz with standard 0x17 in mode A, otherwise 2.220 MHz with standard 0x2F (the reverse of j), IF/filter profile 2. The NCO sample rate is 6.144 MHz. The standard takes effect at the next tune.

## Notes

- Port: the SDS100 micro-USB port (USB1), a USB CDC serial device with VID 0x1965 and PID 0x0019, product string 'SDS100 Serial Port'. It answers only after the host has set line coding, which any terminal program does when it opens the port; the baud rate is irrelevant. There is no banner, prompt or echo, and reply lines end with CR only.
- Send single bytes with no CR. A byte that is not a command is dropped with no reply, so a client sees a timeout rather than ERR. The same command table is also fed by two board UARTs that the host cannot reach.
- Thirteen lower-case keys (o q w d r m z h l s t u v) are handled on the USB port only, before the shared table; h and l are also shared-table keys on the board UARTs, where they retune the NCO instead.
- Read from the sub-CPU firmware image 1.03.06 and cross-checked against 1.03.15 (handler identical); not yet tried on the radio. None of the 11 radio checks in the note has run.
- Boot defaults: NCO 2.22 MHz and mode F. Standard 0x2F prints as R840_FM in the '.' dump; any other value prints R840_DVB_T2_1_7M.
- No undo key.
- Nothing is written to flash: all console state lives in RAM, in the R840 tuner registers and on one GPIO line, so a power cycle restores the boot state.
- The main CPU may re-send its own settings on the next channel or mode change and overwrite this change (inferred from the shared UART command table; untested, radio check 5).
- Radio check 7: which NCO profiles the radio uses in normal operation.
- One of nine NCO keys: e f g h i j k l x; h and l reach this table only from the board UARTs.
- j, k and x pick their frequency from the demodulation mode set with N F A W B (mode A = 3).

## Sources

- RESEARCH hub/notes/subcpu-console.md (section 5a)
