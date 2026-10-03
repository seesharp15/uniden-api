# `AVD` — Set avoid state

Avoids permanently or temporarily, or stops avoiding, a system, department, site, channel, CC hit, search frequency, ID-search TGID or discovery hit.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | documented |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05, PLAN017 0.17 |
| Effect (worst form) | destructive |
| Reply classes seen | `CMD,OK`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ◐ documented |  | [RC2 p.7]. Firmware 1.03.01 answered all 27 V0.01 commands [RESEARCH sources/rbn-sieve-fw10301.json]; no AVD exchange captured on 1.23.15 |
| SDS150 | ◔ reported |  | Listed as a known command by radiocli on 1.00.37; noted as the way to avoid an individual system [WEB radiocli protocol.md] |
| SDS200 | ◐ documented |  | [RC2 p.7] |
| BCD436HP | ◐ documented |  | [X36 p.7]; the RH-536HP client sends it with the comma before STATUS [RH536 RemoteCommand.cs] |
| BCD536HP | ◐ documented |  | [X36 p.7] [RH536 RemoteCommand.cs] |

## Forms

### `AVD,<target>,<option1>,<option2>,1` (permanent)

Effect: **destructive**

| Field | Shape | | Meaning |
|---|---|---|---|
| `target` | enum {SYS, DEPT, SITE, CFREQ, TGID, ATGID, AFREQ, CCHIT, TRN_DISCOV, CNV_DISCOV} | required | tkw valid for AVD [RC2 p.14]; STGID goes through ATGID, and CC, SWS_FREQ, CS_FREQ and QS_FREQ through AFREQ |
| `option1` | string | required | xxx1: Index for SYS, DEPT, SITE, CFREQ, TGID, CCHIT; TGID for ATGID and TRN_DISCOV; frequency in 100 Hz units for AFREQ and CNV_DISCOV [RC2 p.14] |
| `option2` | string | required | xxx2: parent system Index for ATGID, otherwise empty; keep the comma [RC2 p.14]. DEPT takes no parent for AVD, unlike NXT/PRV/HLD |
| `status` | enum → enums.avoidStatus | required | 1 Permanent Avoid [RC2 p.7] |

Reply: `AVD,OK`

- A permanent avoid persists across power cycles until cleared by hand or by status 3 [MAN p.20] [MARKS SDS_100_200#scan_avoid].

### `AVD,<target>,<option1>,<option2>,2` (temporary)

Effect: **setting**

| Field | Shape | | Meaning |
|---|---|---|---|
| `target` | enum {SYS, DEPT, SITE, CFREQ, TGID, ATGID, AFREQ, CCHIT, TRN_DISCOV, CNV_DISCOV} | required |  |
| `option1` | string | required |  |
| `option2` | string | required |  |
| `status` | enum → enums.avoidStatus | required | 2 Temporary Avoid [RC2 p.7] |

Reply: `AVD,OK`

- Temporary avoids are cleared at power-off, so re-apply them after a power cycle if needed [MAN p.20] [MARKS SDS_100_200#scan_avoid].

### `AVD,<target>,<option1>,<option2>,3` (clear)

Effect: **setting**

| Field | Shape | | Meaning |
|---|---|---|---|
| `target` | enum {SYS, DEPT, SITE, CFREQ, TGID, ATGID, AFREQ, CCHIT, TRN_DISCOV, CNV_DISCOV} | required |  |
| `option1` | string | required |  |
| `option2` | string | required |  |
| `status` | enum → enums.avoidStatus | required | 3 Stop Avoiding [RC2 p.7] |

Reply: `AVD,OK`

## History

- **X36 1.05**: Command no. 16 of the BCDx36HP spec; the request line already lacks the comma before STATUS and the target sheet's example AVD,AFREQ,4060000,,1 has it [X36 pp.3, 7, 14]. Present since 1.00 (inferred from the x36 history) [X36 p.2].
- **RC001 0.01**: Carried into the SDS spec unchanged, missing comma included [RC001 p.8].
- **RC2 2.00**: Unchanged [RC2 pp.7, 14].

## Timing

- Not measured on the owner's radio. Read the result back with GSI or GLT, as the spec says [RC2 p.7].

## Errata

- The request line is printed AVD,[tkw],[xxx1],[xxx2][STATUS] with no comma before STATUS in every SDS and x36 version [RC2 p.7] [RC200 p.7] [RC001 p.8] [X36 p.7]; the target sheet's example AVD,AFREQ,4060000,,1 and Uniden's RH-536HP client both put the comma in [RC2 p.14] [RH536 RemoteCommand.cs].
- The GLT sheet's Avoid legend lists only Off and T-Avoid, while ScannerInfo uses Off, T-Avoid and Avoid [RC2 pp.15, 19].
- AVD,QS_FREQ,4060000,,1 is printed as a bad command: search-mode frequencies are avoided only through AFREQ [RC2 p.14].

## Notes

- Cannot avoid a favorites list, a site frequency, a custom search bank, a Repeater Find frequency, recordings, weather or tone-out channels, or the virtual Unknown department of ID Search [RC2 pp.7, 14].
- On the radio, one press of Avoid gives a temporary avoid and two a permanent one [MAN p.20] [MARKS SDS_100_200#scan_avoid].
- Read the state back as Avoid=Off, T-Avoid or Avoid on the GSI element, or from the GLT record [RC2 pp.7, 15, 19].
- Other clients: Uniden's RH-536HP builds AVD,<type>,<x1>,<x2>,<status> keeping empty fields [RH536 RemoteCommand.cs]; radiocli notes AVD with a system index as the way to avoid an individual system [WEB radiocli protocol.md].
- AVD,OK proves only the field count on the SDS100 [RADIO 2026-09-29]; a missing comma leaves the line one field short, which that radio answers with a bare ERR, as measured for HLD [RADIO 2026-10-01].

## Sources

- RC2 p.7
- RC2 p.14
- RC2 p.15
- RC2 p.19
- RC200 p.7
- RC001 p.8
- X36 p.3 (command list)
- X36 p.7
- X36 p.14
- PLAN017 p.7
- RH536 RemoteCommand.cs
- RESEARCH sources/rbn-sieve-fw10301.json
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- MAN p.20
- MARKS SDS_100_200#scan_avoid
