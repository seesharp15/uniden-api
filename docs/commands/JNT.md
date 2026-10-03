# `JNT` — Jump to number tags

Jumps to a channel by its favorites-list, system and channel number tags.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | documented |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05 |
| Effect (worst form) | reversible |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  |  |
| SDS150 | ◐ documented |  |  |
| SDS200 | ◐ documented |  |  |
| BCD436HP | ◐ documented |  | X36 1.05 |
| BCD536HP | ◐ documented |  | X36 1.05 |

## Forms

### `JNT,<favorites_tag>,<system_tag>,<channel_tag>` (main)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `favorites_tag` | string | required |  |
| `system_tag` | string | required |  |
| `channel_tag` | string | required |  |

Reply: `JNT,OK`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Notes

- RC2 docs: Favorites/system tags 0-99; channel tag 0-999. These are tags, not RAM indices or quick keys.
- interactions: Uniden's remote head sends `JNT,<fav>,<sys>,<chan>`
- open: Behaviour with an unused tag; untested.

## Sources

- RC2 p.5
- X36 p.3 (command list)
- MARKS SDS_100_200#Using_Number_Tags
- WEB uniden-info/RH-536HP_mkII_code_src/RH-536HP_mkII_code_v0_02_12/RH-x36HP/RemoteCommand.cs
