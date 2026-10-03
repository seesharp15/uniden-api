# `T` — Sub-CPU: re-run test-mode setup

Re-runs the test-mode setup with the current A and B parameters. No reply.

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

### `T` (rerun)

Effect: **hazardous**

- Setup: stop the ADC, cancel any pending D capture, retune the R840 at the current frequency with standard 0x2F (FM), set the ADC descriptor match value, recompute the NCO, re-initialise the DSP and restart the ADC. The A and B values are whatever E G H I J K L last set (0 and 0 after S or at boot).

## Notes

- Port: the SDS100 micro-USB port (USB1), a USB CDC serial device with VID 0x1965 and PID 0x0019, product string 'SDS100 Serial Port'. It answers only after the host has set line coding, which any terminal program does when it opens the port; the baud rate is irrelevant. There is no banner, prompt or echo, and reply lines end with CR only.
- Send single bytes with no CR. A byte that is not a command is dropped with no reply, so a client sees a timeout rather than ERR. The same command table is also fed by two board UARTs that the host cannot reach.
- Thirteen lower-case keys (o q w d r m z h l s t u v) are handled on the USB port only, before the shared table; h and l are also shared-table keys on the board UARTs, where they retune the NCO instead.
- Read from the sub-CPU firmware image 1.03.06 and cross-checked against 1.03.15 (handler identical); not yet tried on the radio. None of the 11 radio checks in the note has run.
- Enters a test configuration that stops normal reception until S is sent (or the radio is power-cycled). The hazard field has no value for a mode with a console exit key, so it is left null; the denylist flag carries the refusal.
- Exit with S. T also recomputes the test NCO without any D offset.
- Nothing is written to flash: all console state lives in RAM, in the R840 tuner registers and on one GPIO line, so a power cycle restores the boot state.

## Sources

- RESEARCH hub/notes/subcpu-console.md (section 5d)
- RESEARCH hub/notes/subcpu-console.md (section 6)
