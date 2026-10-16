# `VOL` — Read/write volume

Reads or sets the master volume; 0-15 on the SDS100 and SDS150, 0-29 on the SDS200.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | measured |
| Documented in | RC2 2.00, BCD396T 7.13 |
| Effect (worst form) | setting |
| Reply classes seen | `data`, `CMD,OK`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | Range 0-15 [RC2 p.12]; set acknowledged VOL,OK [RADIO 2026-09-29]; answered on 1.03.01 in 2018 [RESEARCH sources/rbn-sieve-fw10301.json]; sdsctl validated volume on 1.26.01 [SDSCTL supported-models.md] |
| SDS150 | ◔ reported |  | Range 0-15 [RC2 p.12]; a set is acknowledged with the bare name VOL on 1.00.37 [WEB radiocli protocol.md] |
| SDS200 | ◔ reported |  | Range 0-29 [RC2 p.12]; on 1.26.01 over UDP, volume set 0 to 1 to 0 with VOL,OK each time and confirmed by reads [SDSCTL supported-models.md] |
| BCD436HP | ● measured | 1.28.15 | Works on 1.28.15, range 0-15 as on the SDS100 (the owner, 2026-10-06); VOL,3 then VOL read back 3 |
| BCD536HP | ◔ reported |  | Not in X36 1.05 [X36 p.3]; polled by the RH-536HP client [RH536 Form1.cs] |

## Forms

### `VOL` (get)

Effect: **read-only**

Reply: `VOL,<level>`

| Field | Shape | | Meaning |
|---|---|---|---|
| `level` | int SDS100 0–15, SDS150 0–15, SDS200 0–29 | required |  |

### `VOL,<level>` (set)

Effect: **setting**

| Field | Shape | | Meaning |
|---|---|---|---|
| `level` | int SDS100 0–15, SDS150 0–15, SDS200 0–29 | required | [RC2 p.12]. The SDS100 does not range-check: VOL,99 answers OK [RADIO 2026-09-29] |

Reply: `VOL,OK`

Reply: `VOL`

- Only the field count is checked: an unreadable value is written anyway (volume became 0), and 99 is accepted on a 0-15 radio. Read back to confirm [RADIO 2026-09-29].
- Accept either acknowledgement and re-read VOL afterwards.

## History

- **BCD396T 2004**: Same get and set forms; 0 off, 1-15; the set answered VOL,OK [BCD396T p.35].
- **X36 1.05**: Not in the BCDx36HP command list [X36 p.3], yet Uniden's RH-536HP client for that radio polls VOL continuously [RH536 Form1.cs].
- **RC001 0.01**: Not listed [RC001 p.3], although the PSI/GSI Property VOL attribute already gave 0-29 or 0-15 [RC001 p.20]; SDS100 firmware 1.03.01 answered VOL in rbn's 2018 sieve [RESEARCH sources/rbn-sieve-fw10301.json].
- **RC2 2.00**: First documented, shaded as new, with no revision-history line [RC2 pp.2, 12]; absent from V1.02 [RC200 p.3].

## Timing

- Round trip: median 3.2 ms
- Median on SDS100 1.23.15 [RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md]. Uniden's RH-536HP client re-reads VOL and SQL after every STS poll unless the user is editing the box [RH536 Form1.cs].

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-29 | SDS100 1.23.15 | `VOL,fdsjfkdls,fd` | `ERR` | Two fields: wrong field count, volume unchanged. (RESEARCH sources/sds100-observed.json) |
| 2026-09-29 | SDS100 1.23.15 | `VOL,fdsjfkdlsfd` | `VOL,OK` | One unreadable field: accepted, and the volume was set to 0. (RESEARCH sources/sds100-observed.json) |
| 2026-09-29 | SDS100 1.23.15 | `VOL,99` | `VOL,OK` | Out of range on a 0-15 radio and still accepted. (RESEARCH sources/sds100-observed.json) |
| 2026-09-28 | SDS100 1.23.15 | `VOL,99 then VOL` | `VOL,OK then VOL,7` | From session transcripts, re-check. Neither clamped to 15 nor set to 0, so the coercion rule is not simply default-to-zero. (RESEARCH sources/sds100-observed.json) |
| 2026-09-29 | SDS100 1.23.15 | `VOL padded to 256 wire bytes including CR` | `answered normally` | Receive-buffer probe. (RESEARCH sources/sds100-observed.json) |
| 2026-09-29 | SDS100 1.23.15 | `VOL padded to 257 wire bytes` | `no reply; the link was wedged until reconnect` | The data exactly fills the 256-byte buffer and the CR has nowhere to go. Do not re-test casually. (RESEARCH sources/sds100-observed.json) |
| 2026-09-29 | SDS100 1.23.15 | `VOL padded to 258 wire bytes` | `ERR` | A data byte overflows, the overflow check fires, and the link survives. (RESEARCH sources/sds100-observed.json) |
| 2026-09-28 | SDS100 1.23.15 | `VOL in program mode (after PRG)` | `answered unchanged` | Walk health check: VOL, SQL, DTM, URC and GLT,FL kept working while SVC and LCR answered ERR and FQK answered NG. (RESEARCH sources/sds100-observed.json) |
| 2026-10-06 | BCD436HP 1.28.15 | `VOL,3 then VOL` | `VOL,OK then VOL,3` |  (RESEARCH uniden_rosettastone tools/filexfer/FINDINGS.md) |

## Reported

Seen by someone else on their hardware, or in notes this project does not treat as a source of truth; not repeated here yet.

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-10-03 | SDS100 1.23.15 | `KEY,^,P then knob turns` | `The screen's bottom rows show VOLUME LEVEL with the level, the battery voltage and a 15-cell bar; each turn moves the level by one, here and in the S0 row's VOL: field` | The knob route to the same setting; another push, another key or about 10 s idle ends volume mode. Date is the commit date of RadioFreq's note; the observation was made on the owner's SDS100 (1.23.15) while building its demo radio. From RadioFreq's notes on the same radio; not a source of truth, so reported until repeated here. (RF docs/live/sds100-behavior.md) |

## Errata

- VOL appears in V2.00 shaded as new with no revision-history line, and is absent from V0.01, V1.02 and the x36 list [RC2 pp.2, 12] [RC001 p.3] [RC200 p.3] [X36 p.3]; the firmware had it in 2018 and Uniden's x36 client used it in 2015, so this is documentation lag (inferred).
- Set acknowledgement: the spec prints the bare name [RC2 p.12] and the SDS150 sends it [WEB radiocli protocol.md]; the SDS100 1.23.15 and the SDS200 1.26.01 send VOL,OK [RADIO 2026-09-29] [SDSCTL supported-models.md]. sdsctl has not compared the SDS200's USB setter with UDP [SDSCTL supported-models.md].
- What the SDS100 stores for a bad value is inconsistent: garbage became 0 in one session and 99 read back as 7 in another [RADIO 2026-09-29] [RADIO 2026-09-28].
- The spec does not say what level 0 means; the BCD396T's 0 was off [BCD396T p.35].

## Notes

- Validate the range in the client and read back after every write; OK means parsed, not applied [RADIO 2026-09-29].
- The value is also reported by the GSI/PSI Property VOL attribute [RC001 p.20] and stored as profile.cfg GlobalSetting Volume [FS2 p.20].
- Keeps working in program mode [RADIO 2026-09-28].
- Other clients: Uniden's RH-536HP polls STS, VOL and SQL continuously from a 5 ms timer [RH536 Form1.cs]; sdsctl sends the typed VOL, accepts VOL,OK, then confirms with the getter before reporting success [SDSCTL daemon-api.md].

## Sources

- RC2 p.2
- RC2 p.12
- RC001 p.20 (Property VOL 0-29 or 0-15)
- RC200 p.3 (command list, VOL absent)
- X36 p.3 (command list, VOL absent)
- BCD396T p.35
- RADIO 2026-09-29 fw 1.23.15
- RADIO 2026-09-28 fw 1.23.15
- RESEARCH sources/sds100-observed.json
- RESEARCH sources/rbn-sieve-fw10301.json
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- RF docs/live/sds100-behavior.md
- RH536 Form1.cs
- SDSCTL 2026-10-03/sds200-0.30.0/sds200-0.30.0/docs/supported-models.md
- SDSCTL 2026-10-03/sds200-0.30.0/sds200-0.30.0/docs/daemon-api.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- FS2 p.20 (profile.cfg GlobalSetting Volume)
