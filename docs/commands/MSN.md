# `MSN` — Silent; purpose unknown

Answers nothing on the SDS150 sweep; it was sent immediately after MSM, so the silence may only mean the radio was already leaving for mass storage.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | reported |
| Effect (worst form) | read-only |
| Reply | none expected |
| Reply classes seen | `none` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | · unknown |  | not distinguished; a bare ERR in a letters-only walk would hide an arity requirement |
| SDS150 | ◔ reported |  | radiocli: no reply; inconclusive because it followed MSM |

## Forms

### `MSN` (main)

Effect: **read-only**

Reply: `(no reply observed)`

- radiocli later confirmed MSM alone does the mass-storage switch, so MSN had nothing to do with it.

## Notes

- Purpose unknown; the one observation is confounded by the preceding MSM.

## Sources

- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH hub/notes/web-serial-and-hidden.md
