# `KAL` — Send keepalive

Keeps a session alive; the spec says the radio sends nothing back, the SDS150 is silent, and an SDS200 on 1.23.15 answers ERR.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | conflicting |
| Documented in | RC2 2.00 |
| Effect (worst form) | read-only |
| Reply | none expected |
| Reply classes seen | `none`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◔ reported |  | Never tried on the owner's radio. The undocumented ALV, which answers ALV,OK to any form, is the keep-alive the 1.23.15 command walk found [RESEARCH undocumented-commands.md]; ERR on 1.26.01 (scanner-manager wiki) |
| SDS150 | ◔ reported |  | Silent on 1.00.37, the only name in about 9,500 that answered with silence rather than a refusal; arguments made no difference [WEB radiocli protocol.md] |
| SDS200 | ◔ reported |  | Answers ERR on an SDS200E running 1.23.15 [WEB github/2E0LXY_SDS200.html]; firmware newer than 1.23.15 untested |
| BCD436HP | × absent |  | Not in the X36 1.05 command list [X36 p.3]; the RH-536HP client keeps its session alive with ALV every 10 s instead [RH536 Form2.cs] |
| BCD536HP | × absent |  | Not in the X36 1.05 command list [X36 p.3] [RH536 Form2.cs] |

## Forms

### `KAL` (keepalive)

Effect: **read-only**

Reply: ``

Reply: `ERR`

- Do not wait for a reply; a client that waits after every command hangs on this one until its timeout [WEB radiocli protocol.md].
- Tolerate a stray ERR afterwards so it is not matched to the next command's reply.

## History

- **RC2 2.00**: Added 2025-07-07 (history line Appended KAL command), unnumbered in the command list, with the note that the radio does not return a response [RC2 pp.2-3, 12]. Absent from V0.01, V1.02 and the x36 list [RC001 p.3] [RC200 p.3] [X36 p.3].

## Timing

- No interval or inactivity timeout is specified [RC2 p.12], and no source reports a session dropping for lack of traffic.
- Uniden's RH-536HP client sends ALV every 10 s and re-sends PSI,150 every 5 s with 2 s timeouts, which suggests push sessions expect periodic refresh (inferred) [RH536 Form2.cs].

## Errata

- No response per the spec and on the SDS150; ERR on an SDS200E running 1.23.15 [RC2 p.12] [WEB radiocli protocol.md] [WEB github/2E0LXY_SDS200.html]. Either that firmware predates KAL or the SDS200 never got it (inferred).
- No required interval or timeout is given [RC2 p.12].

## Notes

- radiocli reads KAL as existing for push mode, where no other traffic would otherwise flow [WEB radiocli protocol.md].
- Do not send an empty line as a keep-alive; it answers a bare ERR [WEB radioreference-forums/sds100-putty-385843-p1.html].
- On the SDS100 and the x36 line the practical keep-alive is the undocumented ALV, which answers ALV,OK to any argument and showed no side effect in state reads; Uniden's own client uses it [RESEARCH undocumented-commands.md] [RH536 Form2.cs].
- Other silent names on the SDS100 are SUS and UDP, purpose unknown; silence alone does not make a command a keep-alive [RESEARCH undocumented-commands.md].
- The scanner-manager wiki: KAL answers ERR on the SDS100 (MAIN 1.26.01), though V2.00 lists it; may be SDS200/SDS150 only.

## Sources

- RC2 p.2
- RC2 p.3
- RC2 p.12
- RC200 p.3 (command list, KAL absent)
- RC001 p.3 (command list, KAL absent)
- X36 p.3 (command list, KAL absent)
- RH536 Form2.cs
- RESEARCH undocumented-commands.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB github/2E0LXY_SDS200.html
- WEB radioreference-forums/sds100-putty-385843-p1.html
- WEB github/disturbedkh_scanner-manager_wiki/RE-Serial-Protocol.md (scanner-manager wiki (fetched 2026-10-04; SDS100 MAIN 1.26.01, SUB 1.03.15))
