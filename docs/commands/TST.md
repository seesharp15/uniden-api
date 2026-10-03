# `TST` — Factory test mode

TST,<n>,UNIDEN_TEST_MODE enters factory test n; the serial port disconnects and only a power-down exits. Tests 1-7 cover version, close call, NWR-SAME, keys/LED/headphone and tone-out.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | measured |
| Effect (worst form) | hazardous |
| Hazard | drops-port |
| Deny list | yes: the library refuses it unless the caller opts in |
| Reply classes seen | `ERR`, `none` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | owner ran the tests; the three-field form is why the walk's TST and TST, both got TST,ERR |
| SDS150 | ◔ reported |  | radiocli: TST,ERR to a bare call, so it exists and takes arguments |

## Forms

### `TST,<n>,UNIDEN_TEST_MODE` (enter)

Effect: **hazardous**

| Field | Shape | | Meaning |
|---|---|---|---|
| `n` | int | required | 1 software version, 2 close call, 4 NWR-SAME, 5 key touch/alert LED/headphone, 7 tone-out; 3 and 6 unknown |

Reply: `(enters the test; the serial port disconnects)`

Reply: `TST,ERR`

- The serial port drops once the test starts; power down to exit.
- Bare TST and TST, answer TST,ERR because the real form has three fields.

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-10-01 | SDS100 1.23.15 | `TST,1,UNIDEN_TEST_MODE` | `screen shows Main 1.23.15, Sub 1.03.06, Checksum 4E97 and D6BE, and ESN=<esn>` | D6BE is the 4-hex field at offset 0x40 of the sub image SDS-100-SUB_V1_03_06.firm; 4E97 is presumably the main image's. The test screen shows the serial without the suffix. (RESEARCH sources/owner-notes-2026-10-01.json) |

## Notes

- ProScan sends it from Test and Extras then Protocol Command.
- The power-on key combinations reach similar tests from the keypad.
- How the 4E97 and D6BE checksums are computed is open.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH sources/owner-notes-2026-10-01.json
- RADIO 2026-10-01 fw 1.23.15 (sds100-observed.json#TST)
- WEB radioreference-forums/sds100-protocol-docs-373083-p2.html
- WEB rr-wiki/Uniden_Scanner_Test_Modes_for_the_HP_Series_scanners.html
- RESEARCH rosetta.md#tst
