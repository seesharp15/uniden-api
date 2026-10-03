# `KEY` — Press a front-panel key

Presses a front-panel key, or turns or pushes the knob, as if by hand; the only documented mode is P (press).

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | conflicting |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05, PLAN017 0.17, BCD396T 7.13 |
| Effect (worst form) | reversible |
| Reply classes seen | `CMD,OK`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | KEY,F,H and KEY,F,R answered KEY,OK [RADIO 2026-09-28]; key behaviour mapped on the owner's radio [RF sds100-behavior.md]. The sheet's SDS100 column: V = Backlight, Q and T = none, R = RANG [RC2 p.37] |
| SDS150 | ◔ reported |  | KEY,OK for every code, including R and T which have no key; nothing happens for those [WEB radiocli oddities.md]. No SDS150 column in the sheet [RC2 p.37] |
| SDS200 | ◔ reported |  | No SDS200 column in the sheet [RC2 p.37]. sdsctl verified KEY,A,P / KEY,B,P / KEY,F,P then KEY,B,P / KEY,C,P as the system, department, site and channel hold gestures on SDS200 1.26.01 [SDSCTL daemon-runtime.md] |
| BCD436HP | ◐ documented |  | BCD436HP column: F = Func key, V = Backlight, Q and T = none, A/B/C = SYSTEM/DEPT/CHAN [X36 p.36] |
| BCD536HP | ◐ documented |  | BCD536HP column: F, >, <, ^ = rotary knob, V = VOL push, Q = SQ push, T = SREV [X36 p.36]. Uniden's RH-536HP client drives the radio with KEY [RH536 Form1.cs] |

## Forms

### `KEY,<code>,P` (press)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `code` | key-code → enums.keys | required | One character from the key-code sheet; which keys exist differs per model [RC2 p.37] [X36 p.36] |
| `mode` | enum → enums.keyModes | required | P is the only value any SDS or x36 document shows, in the popup example KEY,E,P [RC2 p.25] [X36 p.25] |

Reply: `KEY,OK`

- The reply says only that the line had the right shape: KEY,OK comes back for codes with no key on the model, and for any key while the keypad is locked by program mode [WEB radiocli oddities.md] [WEB radiocli protocol.md].
- Uniden's own clients send P for clicks on the virtual display and for popup buttons [RH536 Form1.cs] [RH536 PopupScreenForm.cs].

### `KEY,<code>,H` (hold)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `code` | key-code → enums.keys | required |  |
| `mode` | enum {H} | required | Hold until release; defined only in the BCD396T spec [BCD396T p.10] |

Reply: `KEY,OK`

- Not in any SDS or x36 document. Uniden's RH-536HP client sends H on mouse-down and R on mouse-up for every virtual key [RH536 Form1.cs], so the x36 firmware understands it (inferred from the client).
- The SDS100 answers KEY,OK to KEY,F,H, but since any two-field KEY gets OK that proves nothing about the effect; untested whether it holds the key [RADIO 2026-09-28] [RADIO 2026-09-29].

### `KEY,<code>,R` (release)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `code` | key-code → enums.keys | required |  |
| `mode` | enum {R} | required | Release a held key; defined only in the BCD396T spec [BCD396T p.10] |

Reply: `KEY,OK`

- The BCD396T's Func+Scan example is KEY,F,H then KEY,S,P then KEY,F,R [BCD396T p.10]; the RH-536HP client sends R on mouse-up [RH536 Form1.cs]. The SDS100 answers KEY,OK to KEY,F,R; effect unverified [RADIO 2026-09-28].

### `KEY,<code>,L` (long-press)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `code` | key-code → enums.keys | required |  |
| `mode` | enum {L} | required | Long press; defined only in the BCD396T spec [BCD396T p.10] |

Reply: `KEY,OK`

- Never sent to an SDS or x36 radio in any source. On the SDS100 a long press of a Func-prefixed digit (Func, hold 4 for 3 s) toggles global attenuation [MAN p.23] [MARKS SDS_100_200#keypad], which is the test that would show whether L works.

## History

- **BCD396T 2004**: KEY,[KEY_CODE],[KEY_MODE] with four modes: P press, L long press, H hold until release, R release; codes M F H S L 0-9 . E > < ^ P [BCD396T p.10].
- **X36 1.05**: Command no. 3 of the BCDx36HP spec, same request and reply, KEY_MODE not enumerated; the key-code sheet has BCD536HP and BCD436HP columns [X36 pp.3-4, 36].
- **RC001 0.01**: Carried into the SDS spec unchanged; the key-code sheet is missing from this truncated PDF [RC001 p.4].
- **RC200 1.02**: Key-code sheet present, with BCD536HP and SDS100 columns and the A/B/C soft-key rows shaded as new [RC200 p.35].
- **RC2 2.00**: The KEY section is shaded as changed, but its text is identical to V1.02 and V0.01; what changed is not stated [RC2 p.4].

## Timing

- Round trip: median 4.5 ms
- No KEY-specific round trip was measured; 4.5 ms is the median over 300 documented read-only sends on SDS100 1.23.15 [RESEARCH ../NEXT.md].
- Func stays lit for 4 s on the SDS100 (the manual says 3 s) or until the next key, and GSI shows Property F=On while lit [RF sds100-behavior.md] [RADIO 2026-09-28].
- Popups such as System Hold On show for about 2 s and swallow a key pressed meanwhile; wait about 3 s between two presses of the same toggle [RF sds100-behavior.md].
- GSI lags the screen by about 1.5 s after a hold or a setting changes; read STS to see a key land [RF sds100-behavior.md].
- The knob codes < and > flip GSI Property Dir about 0.4 s later [RADIO 2026-09-28].

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `KEY,F,H` | `KEY,OK` | From session transcripts, re-check. Func expired after 4 s; GSI Property F is absent while in a menu. (RESEARCH sources/sds100-observed.json) |
| 2026-09-28 | SDS100 1.23.15 | `KEY,F,R` | `KEY,OK` | From session transcripts, re-check. OK proves only that the field count was right. (RESEARCH sources/sds100-observed.json) |
| 2026-09-28 | SDS100 1.23.15 | `KEY,<,P and KEY,>,P` | `KEY,OK; GSI Property Dir flipped Down/Up about 0.4 s later` | Knob turn while scanning changes the scan direction; the screen text does not change [RF sds100-behavior.md]. (RESEARCH sources/sds100-observed.json) |
| 2026-09-29 | SDS100 1.23.15 | `KEY,Y,P` | `KEY,OK; GSI Mode Audio Replay with ReplayMode INNER_REC, or a Nothing to Replay popup` | Replay key. The reply line itself was not recorded in the session. (RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md) |

## Reported

Seen by someone else on their hardware, or in notes this project does not treat as a source of truth; not repeated here yet.

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-10-03 | SDS100 1.23.15 | `KEY,^,P` | `KEY,OK; the bottom two STS rows become a VOLUME LEVEL caption with the battery voltage and a 15-cell bar (0x01 filled, 0x18 empty, 0x19 the last empty cell); the soft-key style row goes blank` | Knob push enters volume mode; each knob turn then moves the level by one, here and in the VOL: field of the S0 row. Another push, another key or about 10 s idle ends it. Recorded while building RadioFreq's demo radio. From RadioFreq's notes on the same radio; not a source of truth, so reported until repeated here. (RF docs/live/sds100-behavior.md) |
| 2026-10-03 | SDS100 1.23.15 | `KEY,F,P then KEY,^,P` | `KEY,OK each; the same two rows show a SQUELCH LEVEL caption and bar; Func goes out at once` | Func then knob push enters squelch mode, drawn like the volume bar. Date is the commit date of RadioFreq's note; the observation was made on the owner's SDS100 (1.23.15) while building its demo radio. From RadioFreq's notes on the same radio; not a source of truth, so reported until repeated here. (RF docs/live/sds100-behavior.md) |
| 2026-10-02 | SDS100 1.23.15 | `KEY,A,P / KEY,B,P / KEY,C,P / KEY,F,P then KEY,B,P` | `KEY,OK each; system, department, channel and site holds toggle on and off, a popup such as System Hold On showing first for about 2 s` | Soft keys while scanning. Releasing a department hold with KEY,B,P once left Hold=On on the element (issue #25), so read the state back. Date is the commit date of RadioFreq's note; the observation was made on the owner's SDS100 (1.23.15) while building its demo radio. From RadioFreq's notes on the same radio; not a source of truth, so reported until repeated here. (RF docs/live/sds100-behavior.md) |
| 2026-10-02 | SDS100 1.23.15 | `KEY,V,P` | `KEY,OK; GSI Property Backlight toggles between 100 and 0; nothing in the screen text changes` | V is Backlight on the SDS100, as the sheet's SDS100 column says [RC2 p.37]. Date is the commit date of RadioFreq's note; the observation was made on the owner's SDS100 (1.23.15) while building its demo radio. From RadioFreq's notes on the same radio; not a source of truth, so reported until repeated here. (RF docs/live/sds100-behavior.md) |
| 2026-10-02 | SDS100 1.23.15 | `KEY,<digit>,P while scanning` | `KEY,OK; the radio enters Quick Key Navigation (GSI Mode Menu tree, V_Screen menu_input; MSI answers TypeError)` | A digit while scanning is a quick-key entry, not a channel number. E takes a favorites-list quick key and toggles that list; other numbers are refused. Date is the commit date of RadioFreq's note; the observation was made on the owner's SDS100 (1.23.15) while building its demo radio. From RadioFreq's notes on the same radio; not a source of truth, so reported until repeated here. (RF docs/live/sds100-behavior.md) |
| 2026-10-02 | SDS100 1.23.15 | `KEY,M,P in a menu` | `KEY,OK; up one level with the cursor on the entry it came from; at the main menu, back to scanning` | In a menu: > and < move the cursor and wrap; E or ^ enters or takes a value; A and L leave the menu; . deletes in a number entry. Date is the commit date of RadioFreq's note; the observation was made on the owner's SDS100 (1.23.15) while building its demo radio. From RadioFreq's notes on the same radio; not a source of truth, so reported until repeated here. (RF docs/live/sds100-behavior.md) |

## Errata

- KEY_MODE is enumerated in no SDS or x36 document; the only example is KEY,E,P [RC2 p.25] [X36 p.25]. The P/L/H/R set exists only in the BCD396T spec [BCD396T p.10], and Uniden's RH-536HP client uses H on mouse-down and R on mouse-up [RH536 Form1.cs].
- V2.00 shades the KEY section as changed although its text is identical to V1.02 and V0.01 [RC2 p.4] [RC200 p.4] [RC001 p.4]; the visible sheet change (shaded A/B/C rows) dates from V1.02 [RC200 p.35].
- The key sheet's SDS100 column lists R as RANG (Range) [RC2 p.37]; radiocli reports that KEY,R and KEY,T do nothing on the SDS100/SDS150 because those keys do not exist [WEB radiocli oddities.md], and the manual's key table shows no Range key [MAN p.23].
- The sheet has no SDS200 or SDS150 column in any version [RC2 p.37]; the SDS200's Func is a push of its scroll control and it has a separate squelch knob, so V and Q may mean something else there (inferred) [MARKS SDS_100_200#keypad].

## Notes

- KEY,OK is not confirmation. The SDS100 checks only the field count [RADIO 2026-09-29]; confirm every press with GSI, STS or GST.
- Quick-key toggles made by key press, or by hand, are never pushed over serial; poll FQK, SQK or DQK afterwards [WEB radioreference-forums/sds100-protocol-docs-373083-p2.html].
- Func-prefixed combinations: send KEY,F,P then the second key within the Func window (4 s measured on the SDS100), checking GSI Property F=On in between; F is absent from GSI while in a menu [RF sds100-behavior.md] [RADIO 2026-09-28]. The BCD396T's H/P/R hold form is the alternative, unverified on the SDS [BCD396T p.10].
- On-screen dialogs: read the PopupScreen's Button KeyCode from GSI and send KEY,<KeyCode>,P, as the spec's USB-mode example does [RC2 p.25] [X36 p.25].
- Never press L (Avoid) to test anything: it avoids the current channel. Func plus a digit changes settings (dimmer, weather, display mode, attenuator); do not explore them [RF sds100-behavior.md].
- Other clients: Uniden's RH-536HP sends KEY,<code>,P for clicks and H/R for mouse-down and mouse-up [RH536 Form1.cs] [RH536 PopupScreenForm.cs]; sdsctl exposes no generic KEY passthrough and allows only its verified hold gestures with codes F, A, B and C [SDSCTL daemon-api.md] [SDSCTL daemon-runtime.md].
- In program mode (PRG) the keypad is locked: KEY,M,P answered OK and nothing happened on the SDS150 [WEB radiocli protocol.md].

## Sources

- RC2 p.4
- RC2 p.25
- RC2 p.37
- RC200 p.4
- RC200 p.35
- RC001 p.4
- X36 p.3 (command list)
- X36 p.4
- X36 p.25
- X36 p.36
- PLAN017 p.4
- BCD396T p.10
- RADIO 2026-09-28 fw 1.23.15
- RADIO 2026-09-29 fw 1.23.15
- RESEARCH sources/sds100-observed.json
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- RESEARCH ../NEXT.md
- RF docs/live/sds100-behavior.md
- RH536 Form1.cs
- RH536 PopupScreenForm.cs
- SDSCTL 2026-10-03/sds200-0.30.0/sds200-0.30.0/docs/daemon-runtime.md
- SDSCTL 2026-10-03/sds200-0.30.0/sds200-0.30.0/docs/daemon-api.md
- WEB github/readmes/albeebe_radiocli_research_oddities.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p2.html
- MAN p.23
- MARKS SDS_100_200#keypad
