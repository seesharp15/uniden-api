# `TST` — Test mode: TST,X,UNIDEN_TEST_MODE

`TST,<n>,UNIDEN_TEST_MODE` enters factory test n; the serial port disconnects and only a power-down exits.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | inferred |
| Effect (worst form) | hazardous |
| Hazard | drops-port |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers on the owner's radio (2026-09-28 walk or later session); answered on fw 1.03.01 (rbn's sieve, 2018) |

## Forms

### `TST` (main)

Effect: **hazardous**

Reply: `TST,ERR`

## Notes

- undocumented catalog: Test mode: TST,X,U… (211 characters; display dump reduced to its shape)
- pitfalls: Drops the serial port; power down to exit
- interactions: TST,1 on the owner's radio shows Main Version 1.23.15, Sub version 1.03.06, Checksum 4E97, D6BE, ESN; D6BE equals the 4-hex field at offset 0x40 of SDS-100-SUB_V1_03_06.firm
- interactions: Power-on key combinations reach similar tests from the keypad (system domain)
- interactions: ProScan sends it from Test and Extras → Protocol Command
- open: What are tests 3 and 6?
- open: How are the checksums 4E97 and D6BE computed? (Not reproduced by sums or 19 CRC-16 variants.)
- reported by the owner (2026-10-01): TST,X,UNIDEN_TEST_MODE: enters test X; the serial port disconnects; power down to exit
- reported by the owner: X: 1 software ver… (297 characters; display dump reduced to its shape)
- Test mode drops the serial port; power down to exit.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH sources/owner-notes-2026-10-01.json
- RADIO 2026-10-01 fw 1.23.15 (sds100-observed.json#TST)
- WEB radioreference-forums/sds100-protocol-docs-373083-p2.html
- RESEARCH rosetta.md#tst
- RESEARCH firmware.md
