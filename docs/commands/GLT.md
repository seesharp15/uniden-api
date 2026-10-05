# `GLT` — Get list

Enumerates one kind of object the radio has loaded (favorites lists, systems, departments, sites, channels, avoids, tone-outs, search banks, recordings, discovery sessions) as a GLT XML document; the Index values it returns are the handles HLD, AVD, NXT/PRV, MNU, JPM and AST use.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | measured |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05 |
| Effect (worst form) | read-only |
| Paged reply | yes (Footer EOT) |
| Reply classes seen | `xml` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | GLT,FL at 11.3 ms median; multi-frame replies on a 53-list FL; works in program mode. |
| SDS150 | ◔ reported | 1.00.37 | Replies capped near 1 KB with Footer EOT=0 and no way to fetch the rest; GLT,SYS on the Full Database locks the radio until a power cycle (WEB radiocli). |
| SDS200 | ◔ reported | 1.26.01 | sdsctl implements exactly GLT,FL over USB and UDP with numbered Footer reassembly; other kinds deferred (SDSCTL docs/advanced-protocol-research.md). |
| BCD436HP | ◐ documented |  | X36 pp.7, 12-14; Uniden's RH-536HP client sends GLT,<kind>[,<x1>[,<x2>]] and asks for UREC_FOLDER (RH536 RemoteCommand.cs, Form_PlayMode_UserRec.cs). |
| BCD536HP | ◐ documented |  | X36 pp.7, 12-14. |

## Forms

### `GLT,<kind>[,<parent_index>]` (list)

Effect: **read-only**

| Field | Shape | | Meaning |
|---|---|---|---|
| `kind` | enum → enums.listKinds | required | 16 kinds on the GLT sheet plus WX and CCHIT from the target sheet; UREC_FOLDER is the target sheet's name for UREC [RC2 pp.14-15]. |
| `parent_index` | index | optional | Required for SYS (favorites list), DEPT and SITE (system), CFREQ and TGID (department), SFREQ (site), ATGID (system), UREC_FILE (folder), CCHIT (department); absent for FL, AFREQ, FTO, CS_BANK, UREC, IREC_FILE, TRN_DISCOV, CNV_DISCOV, WX [RC2 pp.14-15]. |

Reply: `GLT,<XML>, followed by <GLT> with one child element per record, named after the kind, then </GLT>` (XML document GLT)

- An unknown kind is not refused: GLT,NOPE returned the favorites list. Check the element names in the reply, not the absence of an error [RESEARCH sources/sds100-observed.json#GLT; WEB radiocli oddities].
- Only objects loaded into RAM have an Index, so a favorites list the radio is not monitoring may not appear in GLT,FL at all; the Select Lists to Monitor menu has every list [RC2 p.27; RESEARCH ../NEXT.md].
- A conventional department asked for TGID returns an empty document; a department is two requests, CFREQ and TGID [WEB radiocli oddities].

## History

- **X36 1.04-1.05**: GLT description changed twice in the x36 line (p.2); X36 1.05 lists the same 16 requests, the same record fields and expands SAL as 'Sub Audio Lockout (Tone L/O)' (pp.12-13).
- **RC001 0.01**: Carried over unchanged (pp.7, 14-15); SAL expansion dropped.
- **RC2 2.00**: No change (pp.7, 15-16).

## Timing

- Round trip: median 11.3 ms
- GLT,FL median 11.3 ms on the SDS100 1.23.15 [RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md].
- A long reply arrives in several frames; a client that stops at the first CR-terminated frame reads the tail as the next command's reply. Read until </GLT> and the line is quiet [RESEARCH sources/sds100-observed.json#GLT].

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `GLT,NOPE` | `GLT,<XML>, with the full favorites-list document` | Bad kind ignored; no error. (RESEARCH sources/sds100-observed.json) |
| 2026-09-28 | SDS100 1.23.15 | `GLT,FL` | `GLT,<XML>, then <GLT> with one <FL> per list and a <Footer No="1" EOT="0"/> on a complete one-frame reply` | Includes two synthetic rows: 'Full Database' at Index 4294967295 and 'Search with Scan' at 4261412864 (0xFE000000). Median 11.3 ms. Still answers in program mode. (RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md) |
| 2026-10-01 | SDS100 1.23.15 | `GLT,FL (53 lists)` | `A reply longer than the library's first read; the tail arrived as the next command's reply (FrameError on JPM)` | Reading until quiet works. A favorites list created on the radio did not appear in GLT,FL until scanning loaded it. (RESEARCH sources/sds100-observed.json) |
| 2026-09-28 | SDS100 1.23.15 | `GLT,SITE,<system Index> (one request per system in the monitored list)` | `GLT,<XML>, with one <SITE> per site` | How the owner's analysis page enumerates sites; a site under a different system than the one being scanned is only reachable this way. (RESEARCH ../NEXT.md) |

## Errata

- Footer semantics differ by link. SDS100 serial: EOT="0" on a complete one-frame reply, and a long reply spans several frames. SDS150 serial: replies capped near 1 KB, Footer No="1" EOT="0", and re-asking returns the same first part (9 of 10 banks, 7 of 40 channels); GLT,CS_BANK,2 is ignored. SDS200 UDP: datagrams numbered with EOT="1" on the last and re-requested on a gap [VSN]. Over serial, EOT does not mean 'more to come' (inferred: a leftover of the UDP framing).
- The GLT sheet names the folder kind UREC while the target sheet says UREC_FOLDER, in every version [RC2 pp.14-15; X36 pp.12, 14]; Uniden's own client asks for UREC_FOLDER and reads <UREC_FOLDER> elements [RH536 Form_PlayMode_UserRec.cs].
- WX and CCHIT are GLT targets on the target sheet but have no request line or record layout on the GLT sheet [RC2 pp.14-15].
- Attribute spellings on the sheet: ATGID 'index' in lower case, TGID 'Audio Type' with a space, CNV_DISCOV 'Logginig' [RC2 p.15]; the radio's spellings are unverified, so a parser must not demand them.
- The example's N_Tag="999" exceeds the 0-99 favorites tag range [RC2 pp.5, 16].
- The GLT sheet's Avoid legend lists only Off and T-Avoid; ScannerInfo uses Off, T-Avoid and Avoid [RC2 pp.15, 19].
- SAL: docs/lists.md calls 'subaudio lock' an interpretation; the x36 spec expands it as 'Sub Audio Lockout (Tone L/O)' [X36 p.12], so it is documented for the x36 line.
- GLT,SYS on the Full Database (Index 4294967295) returned a short wrong answer and then locked an SDS150 until a power cycle; radiocli refuses to send it [WEB github/readmes/albeebe_radiocli.README.md]. Untested on the SDS100.

## Notes

- The Index is a RAM handle used by HLD and AVD; MyId relates to the RadioReference id; both are stale once DB_Counter changes [RC2 pp.15, 27].
- Only the first target-sheet option is used by GLT; its parent requirements per kind are on the target sheet [RC2 p.14].
- Uniden's client reopens the serial port on a GLT exception [RH536 RemoteCommand.cs].
- Open: does the SDS100 ever truncate a GLT reply, or always send every frame? Capture raw bytes of GLT,FL and a large GLT,TGID with a long read timeout (hub answer Q-serial-0384). Open: GLT,WX and GLT,CCHIT replies on the SDS100.
- The scanner-manager wiki reports GLT,SYS working on the SDS100 (1.26.01) though in no SDS spec, and multi-chunk XML pagination with <Footer No="N" EOT="0\|1"/> concatenated until EOT="1".

## Sources

- RC2 p.7
- RC200 p.7
- RC001 p.7
- X36 p.7
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#GLT)
- RADIO 2026-10-01 fw 1.23.15 (sds100-observed.json#GLT)
- RESEARCH ../NEXT.md
- RESEARCH consolidation/agent-reports/2026-10-01-old-session-findings.md
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- WEB github/readmes/albeebe_radiocli_research_oddities.md
- WEB github/readmes/albeebe_radiocli.README.md
- SDSCTL docs/advanced-protocol-research.md
- RH536 RemoteCommand.cs
- RH536 Form_PlayMode_UserRec.cs
- VSN (Footer No/EOT per datagram)
- RESEARCH hub/notes/rc-vs-existing-docs.md
- WEB github/disturbedkh_scanner-manager_wiki/RE-Serial-Protocol.md (scanner-manager wiki (fetched 2026-10-04; SDS100 MAIN 1.26.01, SUB 1.03.15))
