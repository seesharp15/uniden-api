# `ALV` — Keepalive

Answers OK to any argument with no visible effect; Uniden's own remote head sends it every 10 seconds as a keep-alive.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | reported |
| Effect (worst form) | read-only |
| Reply classes seen | `CMD,OK` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | OK to ALV, ALV,0, ALV,1, ALV,1,2; no change across 14 state reads |
| SDS150 | ◔ reported |  | radiocli: OK to a bare call, nothing visible changed |
| BCD436HP | ◔ reported |  | Uniden's RH-536HP client sends it every 10 s (timer_Alive) |
| BCD536HP | ◔ reported |  | Uniden's RH-536HP client sends it every 10 s (timer_Alive) |

## Forms

### `ALV` (main)

Effect: **read-only**

Reply: `ALV,OK`

- Returns OK to any argument, which is what a keep-alive does.

## Notes

- Uniden's client pairs it with PSI,150 re-sent every 5 s, so push sessions expect periodic refresh.
- A command that always succeeds could be acting unobserved, but 14 state reads showed nothing change.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH rosetta.md
- RH536 RH-x36HP/RemoteCommand.cs
- RH536 RH-x36HP/Form2.cs
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH sources/rbn-sieve-fw10301.json
