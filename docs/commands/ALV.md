# `ALV` — Keepalive; returns OK to anything

Answers OK to any argument with no visible effect; Uniden's own remote head sends it every 10 s as a keep-alive.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented (seed record, not yet reviewed) |
| Confidence | inferred |
| Effect (worst form) | read-only |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | answers on the owner's radio (2026-09-28 walk or later session); answered on fw 1.03.01 (rbn's sieve, 2018); Active on 1.03.01 and 1.23.15 |
| SDS150 | · unknown |  | OK to a bare call, nothing visible changed |
| BCD436HP | · unknown |  | Sent every 10 s by Uniden's RH-536HP client (timer_Alive) |
| BCD536HP | · unknown |  | Sent every 10 s by Uniden's RH-536HP client (timer_Alive) |

## Forms

### `ALV` (main)

Effect: **read-only**

Reply: `ALV,OK`

## Notes

- undocumented catalog: Returns OK to every argument tried, incl… (300 characters; display dump reduced to its shape)
- pitfalls: A command that always succeeds could be doing something unobserved; 14 state reads showed no change

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH rosetta.md
- WEB uniden-info/RH-536HP_mkII_code_src/RH-536HP_mkII_code_v0_02_12/RH-x36HP/Form2.cs
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH sources/rbn-sieve-fw10301.json
