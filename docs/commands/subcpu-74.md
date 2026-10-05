# `t` — Sub-CPU: binary sample stream mode 1

Switches a continuous binary stream of DSP samples from the DSP stage that runs first on or off (mode 1); 256 bytes go out every time that stage runs.

| | |
|---|---|
| Protocol | subcpu |
| Status | undocumented |
| Confidence | conflicting |
| Effect (worst form) | hazardous |
| Hazard | streams-until-stopped |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply classes seen | `binary` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ? inferred | sub 1.03.06 and 1.03.15 (images) | In the command table of both images; not yet tried on the radio |

## Forms

### `t` (toggle)

Effect: **hazardous**

Reply: `<byte1><byte2> x 128` (binary, 256 bytes)

| Field | Shape | | Meaning |
|---|---|---|---|
| `byte1` | raw | required | 0x80 \| (sample >> 11 & 0x1F): bit 7 marks the first byte of a pair |
| `byte2` | raw | required | (sample >> 6) & 0x1F |

- Sets stream mode 1 unless it is already 1, in which case streaming stops; the other stream key switches modes.

## Notes

- Port: the SDS100 micro-USB port (USB1), a USB CDC serial device with VID 0x1965 and PID 0x0019, product string 'SDS100 Serial Port'. It answers only after the host has set line coding, which any terminal program does when it opens the port; the baud rate is irrelevant. There is no banner, prompt or echo, and reply lines end with CR only.
- Send single bytes with no CR. A byte that is not a command is dropped with no reply, so a client sees a timeout rather than ERR. The same command table is also fed by two board UARTs that the host cannot reach.
- Thirteen lower-case keys (o q w d r m z h l s t u v) are handled on the USB port only, before the shared table; h and l are also shared-table keys on the board UARTs, where they retune the NCO instead.
- USB port only.
- Read from the sub-CPU firmware image 1.03.06 and cross-checked against 1.03.15 (handler identical); not yet tried on the radio. None of the 11 radio checks in the note has run.
- The stream is binary and continuous; a text terminal shows garbage until the key is sent again. A DSP re-initialisation (S, T, E to L) also clears the stream flag.
- Changes only the console's own streaming flag, nothing in the receiver.
- Nothing is written to flash: all console state lives in RAM, in the R840 tuner registers and on one GPIO line, so a power cycle restores the boot state.
- The scanner-manager wiki (SUB 1.03.15, from its own decompile and live tests) calls it a silent mode-flag toggle. That differs from the reading here; both are kept until a capture settles it.

## Sources

- RESEARCH hub/notes/subcpu-console.md (section 4a)
- RESEARCH hub/notes/subcpu-console.md (section 7)
- WEB github/disturbedkh_scanner-manager_wiki/RE-Serial-Protocol.md (scanner-manager wiki (fetched 2026-10-04; SDS100 MAIN 1.26.01, SUB 1.03.15))
