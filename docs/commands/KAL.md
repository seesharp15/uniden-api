# `KAL` — Send keepalive

Keeps a session alive; the radio sends no reply.

| | |
|---|---|
| Protocol | remote |
| Status | documented (seed record, not yet reviewed) |
| Confidence | conflicting |
| Documented in | RC2 2.00 |
| Effect (worst form) | reversible |
| Reply | none expected |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  | Not tried; ALV (undocumented) is the keep-alive the 1.23.15 walk found (serial.alv) |
| SDS150 | ◐ documented |  | Silent, as specified (1.00.37) |
| SDS200 | ◐ documented |  | `ERR` on SDS200E 1.23.15 |
| BCD436HP | · unknown |  | not in X36 1.05 (2017); later x36 firmware untested |
| BCD536HP | · unknown |  | not in X36 1.05 (2017); later x36 firmware untested |

## Forms

### `KAL` (main)

Effect: **reversible**

Reply: `No reply`

## History

- **SDS spec V2.00**: Introduced (first documented in RC2).

## Errata

- No response per the spec and on the SDS150; ERR on SDS200 1.23.15.

## Notes

- RC2 docs: Do not wait for a response. No required interval or inactivity timeout is specified.
- pitfalls: A client that waits for a reply after every command hangs until timeout
- pitfalls: No interval or timeout is specified
- firmware: Spec V2.00 (2025-07-07)

## Sources

- RC2 p.12
- RC2 p.2
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB github/2E0LXY_SDS200.html
