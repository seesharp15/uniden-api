# `PSI` — Push scanner information

Makes the radio push the ScannerInfo XML document on a timer until told to stop; the interval parameter is undocumented and comes from third parties.

| | |
|---|---|
| Protocol | remote |
| Status | documented |
| Confidence | reported |
| Documented in | RC2 2.00, RC200 1.02, RC001 0.01, X36 1.05 |
| Effect (worst form) | reversible |
| Hazard | streams-until-stopped |
| Reply | none expected |
| Reply classes seen | `xml`, `CMD,OK`, `data`, `none` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | On the owner's radio (2026-10-05): PSI,n pushes the ScannerInfo document every n ms, PSI,0 stops; PSI,100 streams without slowing the radio noticeably and PSI,1 also works; a second field is accepted and does nothing; GSI still answers intact while the push runs. sdsctl saw the push end on its own after roughly three minutes on 1.26.01 (SDSCTL docs/tui.md, docs/supported-models.md). |
| SDS150 | ◔ reported | 1.00.37 | radiocli: bare PSI reads the interval back, PSI,1 starts, PSI,0 stops; about 60 KB/s at interval 1 (WEB radiocli protocol). |
| SDS200 | ◔ reported | 1.26.01 | sdsctl over UDP 50536: default PSI,500; the push stopped after about three minutes, so it is re-armed every 120 s; PSI,0 on close (SDSCTL docs/daemon-runtime.md). |
| BCD436HP | ◐ documented |  | X36 pp.7, 15; Uniden's RH-536HP client sends PSI,150 at start and every 5 s, and PSI,0 on close (RH536 Form2.Designer.cs, RemoteCommand.cs). |
| BCD536HP | ◐ documented |  | X36 pp.7, 15; same client. |

## Forms

### `PSI,<interval>` (start)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `interval` | int | required | Push interval; not defined in any spec. Units are inferred to be milliseconds from PSI,1000 giving about one document per second and Uniden's own PSI,150 [WEB psi-clear-buffer; RH536 RemoteCommand.cs]. Milliseconds, measured on an SDS100 1.23.15 (2026-10-05): PSI,250 pushes every 250 ms. Maximum and default are unknown; 1 was accepted by an SDS150 (60 KB/s) and an SDS100, and 100, 150, 250, 500 and 1000 by SDS100/SDS200 radios. |

Reply: `PSI,<XML>, followed by the ScannerInfo document, repeated every interval` (XML document ScannerInfo)

Reply: `PSI,OK`

- Nothing in the protocol is change-driven: PSI repeats the same document on its timer whether or not anything changed [WEB radiocli protocol].
- The push stops by itself after roughly three minutes on SDS100 and SDS200 firmware 1.26.01; clients re-send the start every 120 s [SDSCTL docs/tui.md, docs/daemon-runtime.md]. Uniden's client re-sends PSI,150 every 5 s [RH536 Form2.Designer.cs].

### `PSI,0` (stop)

Effect: **reversible**

| Field | Shape | | Meaning |
|---|---|---|---|
| `interval` | int | required | 0 turns the push off (community and third-party clients; not in the spec). |

Reply: `PSI,OK`

Reply: `none`

- Documents already queued keep arriving in chunks of about 1000 bytes until drained; no command clears the queue. Read until the last </ScannerInfo> and the line is quiet [WEB psi-clear-buffer].

### `PSI` (read-interval)

Effect: **read-only**

Reply: `PSI,<interval>`

## History

- **X36 1.05**: Same two sentences as the SDS versions: the scanner 'outputs information periodically' and the 'user can change interval by parameter' (pp.7, 15); the x36 ScannerInfo matrix has a band_scope column with RfPowerPlot, BandScope and BandScopeRange rows (p.17).
- **RC001 0.01**: Text unchanged (pp.7, 16); the matrix keeps the band_scope column but strikes those three rows (p.18).
- **RC200 1.02**: Matrix gains the waterfall column with WaterfallBand and WaterfallSettings (p.17); request grammar still undefined (p.16).
- **RC2 2.00**: No change to PSI itself (pp.7, 17-18).

## Timing

- SDS150 1.00.37 at interval 1: 296,758 bytes in 5 s, about 60 KB/s of documents [WEB radiocli protocol].
- SDS100 and SDS200 1.26.01: a healthy push ends after about three minutes; sdsctl renews every 120 s and treats 10 s without a parsed frame as stale [SDSCTL docs/tui.md, docs/daemon-runtime.md].
- Uniden's client: PSI,150 re-sent every 5000 ms, ALV every 10000 ms, 2 s command timeouts [RH536 Form2.Designer.cs, VirtualSerialClass.cs].
- On the SDS150 Mute flips with the carrier in the same document as Rssi, and a 640 ms gap separated two speakers; the push rate decides whether such gaps are visible [WEB radiocli protocol].

## Errata

- The PSI request grammar is never defined: every version says only that the interval can be changed 'by parameter' [X36 p.15; RC001 p.16; RC200 p.16; RC2 p.17]. The interval, its units, the stop value and the acknowledgement all come from third parties (reported), not from Uniden's documents.
- The spec example prints no closing </ScannerInfo> [RC2 p.17]; real documents end with it, which is what readers key on [WEB psi-clear-buffer].
- The claim that PSI keeps sending while a status-bar operation blocks GSI is second-hand on the forum, not measured [WEB psi-clear-buffer].
- docs/errata.md's 'PSI request' row stays unresolved: the older specs add nothing [RESEARCH hub/notes/rc-vs-existing-docs.md].

## Notes

- The document itself is the ScannerInfo dictionary (build/data/xml/ScannerInfo): same elements, matrix and attributes as GSI.
- Pushed documents interleave with the replies to other commands on the one line and nothing in a reply says who asked; a reader has to match on the leading command name and drain the push between its own requests [WEB radiocli oddities; RESEARCH hub/catalog/serial.md#serial.one-owner-no-request-ids].
- Over SDS200 UDP each document is split into datagrams carrying <Footer No="n" EOT="0\|1"/>; the client re-requests on a gap [VSN].
- Open: interval units, minimum and maximum on the SDS100; whether a bare PSI reads the interval there; the exact three-minute cut-off. Experiment in hub answer Q-serial-0424 (PSI,1000/500/150/50/10, then PSI,0 and drain).

## Sources

- RC2 p.7
- RC200 p.7
- RC001 p.7
- X36 p.7
- WEB radioreference-forums/psi-clear-buffer-393843-p1.html
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RH536 RemoteCommand.cs
- RH536 Form2.Designer.cs
- RH536 Form1.cs
- SDSCTL docs/tui.md
- SDSCTL docs/daemon-runtime.md
- SDSCTL docs/supported-models.md
- SDSCTL src/sds200/completion.py
- VSN (XML replies split into UDP datagrams with Footer No and EOT)
- RESEARCH hub/notes/rc-vs-existing-docs.md
