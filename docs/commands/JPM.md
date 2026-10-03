# `JPM` — Change scanner mode

Switches the radio into a mode: scan, custom or quick search, Close Call, weather, tone-out, waterfall, replay, user-recording playback or a discovery session.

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

### `JPM,<mode>,<index>` (main)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `mode` | enum {} | required | seed: fill the value set |
| `index` | index | required |  |

Reply: `JPM,OK`

Reply: `JPM,NG`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Notes

- RC2 docs: Modes and index meanings in operation-guide.md. Scan index 0xFFFFFFFF starts at top (library sends decimal 4294967295). Temporary clock may prevent discovery and weather alert.
- pitfalls: With a temporary clock set, JPM to discovery or to WX alert returns NG
- pitfalls: The spec says only that the scanner 'sends NG'; the `JPM,NG` form is assumed
- pitfalls: Refused from program mode (`JPM,SCN_MODE,<all ones>` → `JPM,ERR`, SDS150)
- pitfalls: A long GLT reply left in the buffer was read as JPM's reply (FrameError)
- firmware: WF_MODE added in V1.02

## Sources

- RC2 p.8
- X36 p.3 (command list)
- RC200 p.8
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RADIO 2026-10-01 fw 1.23.15 (sds100-observed.json#GLT)
