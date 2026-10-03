# `GW2` — Get waterfall FFT without separator

The binary twin of GWF: one frame of 240 displayed-FFT values with no separators. Documented only in V2.00, where its page prints GWF; refused on the one radio that tried it.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | conflicting |
| Documented in | RC2 2.00 |
| Effect (worst form) | read-only |
| Reply classes seen | `binary`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | · unknown |  | Documented for the SDS100 in V2.00; never tried. The owner's radio runs 1.23.15 (earlier than the 2025 spec) and has no Waterfall key. |
| SDS150 | ◐ documented |  | V2.00 covers the SDS150; radiocli only notes that a letters-only sweep cannot reach a name with a digit, it did not send GW2 (WEB radiocli protocol). |
| SDS200 | × absent | 1.26.01 | GW2,1,ON over UDP answered a bare ERR after 31.8 ms on 2026-08-31; GW2,1,OFF sent as cleanup. One candidate on one firmware; not proof that no form works (SDSCTL docs/advanced-protocol-research.md). |
| BCD436HP | · unknown |  | Not in X36 1.05 (2017). |
| BCD536HP | · unknown |  | Not in X36 1.05 (2017). |

## Forms

### `GW2,<type>,<on_off>` (get)

Effect: **read-only**. Requires: waterfall-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `type` | enum {1} | required | By analogy with GWF; the GW2 page prints [TYPE] with no value list [RC2 pp.11-12]. |
| `on_off` | enum {ON, OFF} | required | As GWF; not spelled out. |

Reply: `<prefix>,<240 binary bytes> then CR (inferred)` (binary, 240 bytes)

- A binary payload can contain CR or LF bytes, so a line reader cannot frame it; read a fixed length after the prefix and keep text ERR/NG recognition in front of it.
- Stop PWF before sending anything whose reply prefix could be confused with a pushed frame.

## History

- **RC2 2.00**: 'Appended GW2 command' (2025-07-07), unnumbered in the command list as 'Get Waterfall FFT Information without separator' (pp.2-3); section heading 'Get Waterfall FFT Informatio[n] Binary data' (p.11).

## Timing

- The one physical probe: ERR 31.844 ms after GW2,1,ON over UDP (SDS200 1.26.01) [SDSCTL docs/advanced-protocol-research.md].

## Errata

- The command list and revision history say GW2, but the request and reply printed under the GW2 heading both say GWF (copy-paste) [RC2 pp.2-3, 11]. The list title 'without separator' is the only description of what differs from GWF and supports the raw-bytes reading.
- Byte width, signedness, byte order and framing are absent [RC2 p.12]; docs/waterfall.md's 240-byte default is an assumption, not hardware-verified.
- sdsctl's probe sent the command-list spelling GW2,1,ON and got ERR; the page's spelling GWF,1,ON is already the text command and returned a 240-value text frame on the same radio, so neither spelling produced binary data on the SDS200 1.26.01 [SDSCTL docs/advanced-protocol-research.md].
- The hub catalog's 'exists on the SDS150' note overstated radiocli, which never sent GW2 [WEB radiocli protocol].

## Notes

- GW2 and GS2 (a tagged GST twin) are the only known command names containing a digit; AAA-ZZZ sweeps cannot find them [WEB radiocli protocol].
- Open: send GW2,1,ON, GW2,1 and bare GW2 in Waterfall on an SDS150 and an SDS100 with the key, capture raw bytes up to a timeout, and compare with a GWF frame taken just before (hub answers Q-serial-0575, Q-serial-0576).

## Sources

- RC2 p.11
- SDSCTL docs/advanced-protocol-research.md
- SDSCTL docs/daemon-waterfall.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH hub/notes/rc-vs-existing-docs.md
- RESEARCH hub/answers/serial-b.md (Q-serial-0575, Q-serial-0576)
