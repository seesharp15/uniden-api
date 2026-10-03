# `PWF` — Push waterfall FFT

Documented as turning a push of waterfall FFT frames on or off; on real radios it has only been seen to answer PWF,OK, with frames arriving one per GWF request.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | conflicting |
| Documented in | RC2 2.00, RC200 1.02 |
| Effect (worst form) | reversible |
| Hazard | streams-until-stopped |
| Reply | none expected |
| Reply classes seen | `data`, `CMD,OK`, `none` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  | RC200 p.12 covers the SDS100 with the paid Waterfall key; never sent to the owner's radio (no key). |
| SDS150 | ◔ reported | 1.00.37 | radiocli: PWF,<type>,<on/off> answers OK both ways but streamed nothing with the waterfall closed (WEB radiocli protocol). |
| SDS200 | ◔ reported | 1.26.01 | sdsctl over UDP in Waterfall mode: PWF,1,ON answered the one-field PWF,OK and pushed nothing; frames came only per GWF,1,ON; PWF,1,OFF sent at cleanup (SDSCTL docs/daemon-waterfall.md). |
| BCD436HP | · unknown |  | Not in X36 1.05 (2017); the x36 line has no waterfall. |
| BCD536HP | · unknown |  | Not in X36 1.05 (2017). |

## Forms

### `PWF,<fft_type>,<on_off>` (set)

Effect: **reversible**. Requires: waterfall-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `fft_type` | enum {1} | required | 1 = Displayed FFT (240 bins) [RC2 p.11; RC200 p.12]. |
| `on_off` | enum {ON, OFF} | required | Printed only as [ON/OFF]; ON and OFF are the spellings two SDS200/SDS150 clients used and the radios accepted (reported). |

Reply: `PWF,<data1>,...,<dataN>,`

Reply: `PWF,OK`

- The waterfall screen must be open: the SDS150 streamed nothing with it closed and sdsctl put the SDS200 into Waterfall mode by hand first (inferred requirement).
- sdsctl's lifecycle: GST, PWF,1,ON, then GWF,1,ON every 250 ms; GWF,1,OFF then PWF,1,OFF on release [SDSCTL docs/daemon-waterfall.md].

## History

- **RC200 1.01**: 'Append Waterfall' (2023-12-11): PWF and GWF added with JPM WF_MODE and the ScannerInfo waterfall elements (pp.2, 12).
- **RC2 2.00**: Unchanged (p.11).

## Timing

- No cadence is documented and no push has been observed; renderers fed by GWF polling reach about 4 frames per second [SDSCTL docs/daemon-waterfall.md].

## Errata

- The spec says PWF pushes frames [RC2 p.11]; an SDS200 on 1.26.01 answered PWF,OK and pushed nothing, with frames only per GWF request, and an SDS150 answered OK and streamed nothing. Whether PWF only arms GWF, or pushes on some model, firmware or transport (USB rather than UDP), is open.
- ON/OFF token spelling, cadence, amplitude units and the acknowledgement are not defined [RC2 p.11]; the direction label on this page says 'Device' rather than 'Radio'.

## Notes

- Waterfall is a paid upgrade key on the SDS100 and SDS200 [WEB uniden-info/manuals/SDS100Waterfallom.pdf]; the SDS150 has it built in.
- Frame context (centre, span, marker, FFT area) comes from GST and the ScannerInfo WaterfallBand and WaterfallSettings elements [RC2 pp.11, 23].
- Open: PWF,1,ON then 10-30 s of silent listening over USB serial and UDP, with and without GWF (experiment in hub answer Q-serial-0565).

## Sources

- RC2 p.11
- RC200 p.12
- SDSCTL docs/daemon-waterfall.md
- SDSCTL docs/advanced-protocol-research.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB uniden-info/manuals/SDS100Waterfallom.pdf
- RESEARCH hub/answers/serial-b.md (Q-serial-0565)
