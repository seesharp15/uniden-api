# `DTM` — Read/write clock

Reads or sets the clock, with a daylight-saving flag and RTC health.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | documented |
| Documented in | RC2 2.00, RC001 0.01, RC200 1.02, X36 1.05 |
| Effect (worst form) | setting |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 |  |
| SDS150 | ◐ documented |  |  |
| SDS200 | ◐ documented |  |  |
| BCD436HP | ◐ documented |  | X36 1.05 |
| BCD536HP | ◐ documented |  | X36 1.05 |

## Forms

### `DTM` (get)

Effect: **read-only**

Reply: `DTM,<dst>,<YYYY>,<MM>,<DD>,<hh>,<mm>,<ss>,<rtc_status>`

### `DTM,<dst>,<YYYY>,<MM>,<DD>,<hh>,<mm>,<ss>` (set)

Effect: **setting**

| Field | Shape | | Meaning |
|---|---|---|---|
| `dst` | string | required |  |
| `YYYY` | string | required |  |
| `MM` | string | required |  |
| `DD` | string | required |  |
| `hh` | string | required |  |
| `mm` | string | required |  |
| `ss` | string | required |  |

Reply: `DTM,OK`

## History

- **SDS spec V0.01**: Introduced (first documented in RC001).

## Notes

- RC2 docs: RTC status 0 bad, 1 good. DST value encoding and timezone handling are not defined. Caller explicitly supplies DST; no automatic conversion.
- pitfalls: The DST encoding is not stated
- pitfalls: A read has one more field than a write
- interactions: Observed `DTM,1,2026,9,28,16,6,36,1`: not zero-padded; the clock ran about 14 minutes ahead of the host
- interactions: SDS150: `DTM,0,2026,8,5,18,21,26,1`
- interactions: Median 2.2 ms
- interactions: Works in program mode
- open: Is the time local (time-zone applied) or UTC?

## Sources

- RC2 p.8
- X36 p.3 (command list)
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#DTM)
- WEB github/readmes/albeebe_radiocli_research_protocol.md
