# `cds` — cds (lower case; purpose unknown)

Lower-case command reported active on firmware 1.03.01 with no detail; its purpose is unknown.

| | |
|---|---|
| Protocol | remote |
| Status | undocumented |
| Confidence | reported |
| Effect (worst form) | read-only |
| Reply classes seen | `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◔ reported |  | active on 1.03.01 (rbn's 2018 sieve); not retried on 1.23.15 |

## Forms

### `cds` (main)

Effect: **read-only**

Reply: `(active; reply not recorded)`

## Notes

- Lower case; rbn's 2018 sieve recorded only that it was active.
- Not yet sent on 1.23.15; the cd* names look like a debug family (cdb, cdc, cds).

## Sources

- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH sources/rbn-sieve-fw10301.json
