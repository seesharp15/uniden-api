# `JPM` — Jump mode

Switches the radio into a mode: scan, custom search, quick search hold, Close Call, weather, tone-out, waterfall, replay or user-recording playback, or a named discovery session.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | documented |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05 |
| Effect (worst form) | reversible |
| Reply classes seen | `CMD,OK`, `NG`, `CMD,ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  | Sent by the owner's library on 1.23.15 (its reply was once swallowed by a GLT tail); no clean exchange logged. WF_MODE needs the paid Waterfall key. |
| SDS150 | ◔ reported | 1.00.37 | JPM,SCN_MODE with the all-ones index is radiocli's 'just start scanning' and releases a hold; refused with JPM,ERR in program mode (WEB radiocli protocol). |
| SDS200 | ◐ documented |  | RC200 pp.8-9; 2E0LXY's client lists JPM among its UDP commands (WEB github/2E0LXY_SDS200.html). |
| BCD436HP | ◐ documented |  | X36 pp.8-9, no WF_MODE; Uniden's client sends JPM,SCN_MODE,-1 after playback and JPM,UREC_MODE,<folder> (RH536 Form_PlayingSubWindows.cs, Form_PlayMode_UserRec.cs). |
| BCD536HP | ◐ documented |  | X36 pp.8-9, no WF_MODE. |

## Forms

### `JPM,<mode>,<index>` (jump)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `mode` | enum → enums.jpmModes | required |  |
| `index` | string | required | Meaning depends on the mode (see variants); the field is always present. |

Reply: `JPM,OK`

Reply: `NG`

Reply: `JPM,ERR`

- JPM,SCN_MODE,4294967295 is the documented 'start scanning from the top' and the way to leave a hold or an analysis without pressing keys [RC2 p.8; WEB radiocli protocol].
- A valid clock matters: read DTM's RTC status first when a jump to discovery or WX alert answers NG [RC2 p.8].

## History

- **X36 1.01**: 'Added description to JPM command' (p.2); X36 1.05 lists ten modes without WF_MODE (pp.8-9).
- **RC001 0.01**: Same ten modes (pp.8-9).
- **RC200 1.02**: WF_MODE added (shaded) with the waterfall (pp.8-9).
- **RC2 2.00**: Eleven modes, no further change (p.8).

## Timing

- No JPM round trip was recorded; V_Screen reads plain_text for a moment after a mode change on the SDS150, settling within 3 s [WEB radiocli protocol].

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-10-01 | SDS100 1.23.15 | `JPM (sent right after a 53-list GLT,FL)` | `the tail of the GLT document (FrameError), not a JPM reply` | A library bug in reading long GLT replies, not a JPM behaviour; recorded so the collision is not blamed on JPM. (RESEARCH sources/sds100-observed.json) |

## Errata

- The spec prints only 'scanner sends NG response' for the temporary-clock cases [RC2 p.8]; docs/commands.md's JPM,NG form is an assumption.
- The index for SCN_MODE is printed as 0xFFFFFFFF; the wire takes decimal (the owner's library sends 4294967295, Uniden's client sends -1), so the hex is notation, not syntax [RC2 p.8; RH536 Form_PlayingSubWindows.cs].
- Expansions of CTM, QSH, CC, FTO, WF, IREC, TDIS and CDIS are not spelled out in any version; they are inferred from the names and from the GLT kinds [RC2 pp.8, 15].

## Notes

- The 'Reserve' index modes (CTM, QSH, CC, FTO, WF, IREC) have never been sent with an empty or arbitrary index on the SDS100; untested.
- Uniden's x36 client offers SCN, CTM, CC, FTO and WX in its mode dialog [RH536 SelectMode.cs].
- Discovery Run and Go to WX scan/Alert scan are hidden from MSI by design, so JPM is the remote route to them [WEB uniden-info/BCDx36HP_MenuTreeSpecification_V1_07.pdf p.4].

## Sources

- RC2 p.8
- RC200 p.8
- RC001 p.8
- X36 p.8
- RADIO 2026-10-01 fw 1.23.15 (sds100-observed.json#GLT)
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB github/2E0LXY_SDS200.html
- RH536 Form_PlayingSubWindows.cs
- RH536 Form_PlayMode_UserRec.cs
- RH536 SelectMode.cs
- RESEARCH hub/notes/rc-version-diffs.md
