# `GWF` — Get waterfall FFT

Returns one frame of 240 waterfall FFT values as comma-separated text.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | reported |
| Documented in | RC2 2.00, RC200 1.02 |
| Effect (worst form) | read-only |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  | RC200 p.12; needs the paid Waterfall key; never sent to the owner's radio. |
| SDS150 | ◐ documented |  | RC2 p.11; radiocli describes the form from the spec only. |
| SDS200 | ◔ reported | 1.26.01 | sdsctl over UDP in Waterfall mode: each GWF,1,ON returns one fresh frame of 240 lowercase hexadecimal values plus the trailing comma; polled every 250 ms for about 4 frames per second; GWF,1,OFF sent at cleanup (SDSCTL docs/daemon-waterfall.md). |
| BCD436HP | · unknown |  | Not in X36 1.05 (2017). |
| BCD536HP | · unknown |  | Not in X36 1.05 (2017). |

## Forms

### `GWF,<type>,<on_off>` (get)

Effect: **read-only**. Requires: waterfall-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `type` | enum {1} | required | 1 = Displayed FFT (240), documented in V1.02 and dropped from the V2.00 text [RC200 p.12; RC2 p.11]. |
| `on_off` | enum {ON, OFF} | required | Spelling as used by sdsctl and accepted by the SDS200 (reported); the spec prints only [ON/OFF]. |

Reply: `GWF,<data1>,...,<data240>,`

| Field | Shape | | Meaning |
|---|---|---|---|
| `data1..data240` | raw | required | Exactly 240 values and a trailing comma [RC2 p.11]. On the SDS200 1.26.01 each value is a lowercase hexadecimal string; units, scale and calibration are not stated and must not be presented as dBm. |

- One frame per request, not a push: the SDS200 did not keep sending after GWF,1,ON, so sdsctl re-sends it on a 250 ms phase-stable schedule and tolerates fewer than three consecutive misses [SDSCTL docs/daemon-waterfall.md].
- Read the frame's frequency range from GST (lower, centre, upper, span) rather than a span table; the SDS200 reported exact bounds for every span from 360 kHz to 17.28 MHz [SDSCTL docs/daemon-waterfall.md].

## History

- **RC200 1.01**: Added with the waterfall; FFT_TYPE printed as '1 Dispalyed FFT (240)' (p.12).
- **RC2 2.00**: The '1' before 'Dispalyed FFT (240)' is dropped; otherwise unchanged (p.11).

## Timing

- SDS200 1.26.01 over UDP: 30 frames in a 10 s run at the 250 ms poll; three browser clients each saw 4.0-4.1 frames per second; occasional single GWF timeouts recovered without a reconnect [SDSCTL docs/daemon-waterfall.md].

## Errata

- docs/errata.md and docs/waterfall.md call type 1 'an interpretation' because V2.00 prints only 'Dispalyed FFT (240)' under GWF; V1.02 prints '1' there, so the type is documented [RC200 p.12; RESEARCH hub/notes/rc-vs-existing-docs.md].
- Value units, range and cadence are not stated in either version [RC2 p.11]; the hexadecimal syntax is an SDS200 observation, not a documented format.
- 'Dispalyed' is the spec's spelling in both versions.

## Notes

- Why the ON/OFF argument exists on a get command is not explained; sdsctl sends GWF,1,OFF at cleanup as a precaution [SDSCTL docs/daemon-waterfall.md].
- 2E0LXY's SDS200 client lists GWF/PWF among its UDP commands [WEB github/2E0LXY_SDS200.html].
- Open: a GWF exchange over USB serial, and on an SDS100 or SDS150; whether the values are the same on every model.

## Sources

- RC2 p.11
- RC200 p.12
- SDSCTL docs/daemon-waterfall.md
- SDSCTL docs/advanced-protocol-research.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB github/2E0LXY_SDS200.html
- RESEARCH hub/notes/rc-vs-existing-docs.md
