# `PSI` — Stream scanner information

Makes the radio send the ScannerInfo document periodically until stopped.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | documented |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05 |
| Effect (worst form) | reversible |
| Reply | none expected |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  |  |
| SDS150 | ◐ documented |  |  |
| SDS200 | ◐ documented |  |  |
| BCD436HP | ◐ documented |  | X36 1.05 |
| BCD536HP | ◐ documented |  | X36 1.05 |

## Forms

### `PSI,<firmware-specific parameters>` (main)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `firmware-specific_parameters` | string | required |  |

Reply: `XML ScannerInfo stream`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Notes

- RC2 docs: Document says periodic output and config… (232 characters; display dump reduced to its shape)
- pitfalls: After `PSI,0` already-queued XML keeps arriving in ~1000-byte chunks until drained; no command clears the queue; read until `</ScannerInfo>\r`
- pitfalls: Unsolicited documents interleave with command replies (serial.one-owner-no-request-ids)
- interactions: PSI is a timer, not change-driven: the same document pushed on a schedule (SDS150)
- interactions: `Mute` flips with the carrier and is the best keyup/unkey signal; gaps of 640 ms between speakers seen
- open: Interval units, minimum and maximum on the SDS100; never measured locally.

## Sources

- RC2 p.7
- RC2 p.17
- RC2 p.18
- RC2 p.19
- RC2 p.20
- RC2 p.21
- RC2 p.22
- RC2 p.23
- RC2 p.24
- RC2 p.25
- RC2 p.26
- RC2 p.27
- X36 p.3 (command list)
- RC2 p.7
- WEB radioreference-forums/psi-clear-buffer-393843-p1.html
- WEB uniden-info/RH-536HP_mkII_code_src/RH-536HP_mkII_code_v0_02_12/RH-x36HP/RemoteCommand.cs
- WEB github/readmes/albeebe_radiocli_research_protocol.md
