# `JNT` — Jump to number tags

Jumps to a channel by its favorites-list, system and channel number tags, the remote form of the keypad's FL.SYS.CH jump.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | documented |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05, PLAN017 0.17 |
| Effect (worst form) | reversible |
| Reply classes seen | `CMD,OK`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  | [RC2 p.5]. Firmware 1.03.01 answered all 27 V0.01 commands in rbn's 2018 sieve [RESEARCH sources/rbn-sieve-fw10301.json]; no JNT exchange has been captured on 1.23.15 |
| SDS150 | ◔ reported |  | radiocli lists it as a known command on 1.00.37 [WEB radiocli protocol.md] |
| SDS200 | ◐ documented |  | [RC2 p.5] |
| BCD436HP | ◐ documented |  | [X36 p.5]; Uniden's RH-536HP client sends it from its number-tag dialog [RH536 RemoteCommand.cs] |
| BCD536HP | ◐ documented |  | [X36 p.5] [RH536 RemoteCommand.cs] |

## Forms

### `JNT,<favorites_tag>,<system_tag>,<channel_tag>` (jump)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `favorites_tag` | int 0–99 | required | FL_TAG, the favorites list's number tag [RC2 p.5] [X36 p.5] |
| `system_tag` | int 0–99 | required | SYS_TAG, the system's number tag [RC2 p.5] [X36 p.5] |
| `channel_tag` | int 0–999 | required | CHAN_TAG, the channel's number tag [RC2 p.5] [X36 p.5] |

Reply: `JNT,OK`

- Tags are user-assigned shortcuts (GLT and GSI report them as N_Tag), not RAM indexes or quick keys [RC2 pp.15, 19].
- No NG or ERR case is printed [RC2 p.5]; what an unused, duplicated or out-of-range tag does is untested.

## History

- **X36 1.05**: Command no. 6 of the BCDx36HP spec, with the same three tag fields and ranges [X36 pp.3, 5]; no x36 history line mentions it, so present since 1.00 (inferred) [X36 p.2].
- **RC001 0.01**: Carried into the SDS spec unchanged [RC001 p.5]; identical in V1.02 and V2.00 [RC200 p.5] [RC2 p.5].

## Timing

- Not measured. Uniden's RH-536HP client writes the command and does not read its reply [RH536 RemoteCommand.cs].

## Errata

- The GLT example prints a favorites list with N_Tag 999, outside the 0-99 FL tag range [RC2 pp.5, 16].

## Notes

- The keypad equivalent: while holding, type FL.SYS.CH and press Channel (soft key 3) [MAN p.30] [MARKS SDS_100_200#Using_Number_Tags]. The keypad also takes the shorthands .10.36 (current list) and ..36 (current system); the spec defines JNT only with all three tags [RC2 p.5].
- On the keypad, duplicate tags are visited in turn on repeated selection; whether a repeated JNT does the same is untested [MARKS SDS_100_200#Using_Number_Tags].
- Other clients: Uniden's RH-536HP builds JNT,<fav>,<sys>,<chan> from its number-tag dialog [RH536 RemoteCommand.cs].
- Confirm the jump with GSI (channel and Mode); JNT,OK alone proves only the field count on the SDS100 [RADIO 2026-09-29].

## Sources

- RC2 p.5
- RC200 p.5
- RC001 p.5
- X36 p.3 (command list)
- X36 p.5
- PLAN017 p.5
- RH536 RemoteCommand.cs
- RESEARCH sources/rbn-sieve-fw10301.json
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- MAN p.30
- MARKS SDS_100_200#Using_Number_Tags
