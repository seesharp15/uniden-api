# `GST` — Read display and waterfall state

Returns the STS screen followed by mute, the two LED colours, the waterfall/menu mode, waterfall geometry, the global colour mode and the FFT area size.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | conflicting |
| Documented in | RC2 2.00, RC200 1.02 |
| Effect (worst form) | read-only |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  |  |
| SDS150 | ◐ documented |  | LED2 is SDS150 only |
| SDS200 | ◐ documented |  |  |
| BCD436HP | · unknown |  | not in X36 1.05 (2017); later x36 firmware untested |
| BCD536HP | · unknown |  | not in X36 1.05 (2017); later x36 firmware untested |

## Forms

### `GST` (main)

Effect: **read-only**

Reply: `GST,<form>,<text1>,<style1>,...,<textN>,<styleN>,<mute>,<led1>,<led2>,<wf_mode>,<freq>,<mod>,<marker_position>,<center>,<lower>,<upper>,<color>,<fft_size>`

## History

- **SDS spec V1.01**: Introduced (first documented in RC200).

## Errata

- V2.00 labels COLOR_MODE as waterfall display only; the SDS150 shows it tracks the global Set B/W or Color Mode menu.

## Notes

- RC2 docs: Same display layout as STS. All-space text/style fields collapse to empty; commas in text become tabs. LED2 is SDS150 only. See waterfall.md.
- pitfalls: MUTE has no documented values
- pitfalls: The spec explains WF_MODE 0 as the state where 'SDS Link' has no effective mode; 'SDS Link' is not defined anywhere in the specs (inferred: a Uniden app name)
- interactions: COLOR_MODE follows Display Options → Set B/W or Color Mode (0/1/2), with the waterfall never opened: it is the global display mode, not a waterfall setting (SDS150)
- interactions: Commas in Lx_CHAR become `\t`; all-space fields become empty
- firmware: Added in spec V1.02 ('Append GST command', 2023-12-22)
- open: Are LED1 and COLOR_MODE filled on the SDS100 1.23.15 (RSV in V1.02)?
- open: What does MUTE contain?

## Sources

- RC2 p.10
- RC2 p.11
- RC2 p.2
- RC200 p.11
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB github/readmes/albeebe_radiocli_research_oddities.md
