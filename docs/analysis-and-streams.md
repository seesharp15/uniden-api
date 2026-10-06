# Analysis and streams

Most commands answer once. A few switch the radio onto a push channel instead: `PSI` repeats the scanner-information document, `AST` starts one of eight analysis modes, and `PWF` is documented to push waterfall frames. This page covers what each sends, how to keep it running and stop it, and what has been measured. The document `PSI` carries is described on [State and display](./state-and-display.md); framing and the one-owner rule are on [Protocol](./protocol.md); the undocumented debug streams are on [Hidden and debug](./hidden-and-debug.md).

::: info How it is known
Each claim ends with a mark and its source. ● measured on the owner's radio (model, firmware, date) · ◐ documented by Uniden (document and page) · ◔ reported by a third party who tested it · ? inferred, untested · ≠ sources conflict (each side cited). The source keys are explained on [Sources](./sources.md).
:::

## Pushes share the line with replies

The protocol has no request identifiers, so a pushed frame and the reply to a client's own command arrive on the same line with nothing to say who asked. A reader has to match on the leading command name and drain the push between its own requests. ◔ [WEB github/readmes/albeebe_radiocli_research_oddities.md] No push is change-driven: `PSI` repeats the same document on its timer whether or not anything changed. ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md]

| Stream | Start | Stop | How known |
|---|---|---|---|
| ScannerInfo | `PSI,<interval>` | `PSI,0`, then drain | ◐ [RC2 p.17] ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md] |
| Analysis | `AST,<mode>,<parameters>` | none documented; `APR` pauses six modes, a key or mode change leaves | ◐ [RC2 pp.28-34] |
| Waterfall FFT | `PWF,1,ON` | `PWF,1,OFF` | ◐ [RC2 p.11]; no push yet observed |

## PSI: the scanner-information push

Every spec says only that `PSI` outputs the document periodically and that the interval can be changed by a parameter, which is never defined. ◐ [RC2 p.17] [RC001 p.16] [X36 p.15] Third parties found the rest. On an SDS150 1.00.37 a bare `PSI` reads the interval back (`PSI,0` when off), `PSI,1` answers `PSI,OK` and starts the documents, and `PSI,0` stops them. At interval 1 it pushed about 60 KB of documents a second. ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md]

On the owner's SDS100 1.23.15 the interval is milliseconds: `PSI,250` pushes every 250 ms, `PSI,100` streams without slowing the radio noticeably, `PSI,1` also works, `PSI,0` stops, a second field is accepted and does nothing, and `GSI` still answers intact while the push runs. ● SDS100 1.23.15, 2026-10-05

The interval was first inferred to be milliseconds: sdsctl describes its default `PSI,500` as a 500 ms update interval, and Uniden's own client uses 150. ? inferred from [SDSCTL docs/tui.md] [RH536 RemoteCommand.cs]

Stopping is not instant. After `PSI,0`, documents already queued keep arriving in chunks of about 1000 bytes until drained, and no command clears the queue. ◔ [WEB radioreference-forums/psi-clear-buffer-393843-p1.html] Read until the line is quiet after the last closing `</ScannerInfo>`. ? inferred from the same report

Over the SDS200's network port each XML reply is split into datagrams carrying a `Footer` with a packet number and an end flag, which the client watches to find the last packet. ◐ [VSN p.3]

### The three-minute stall

A healthy push does not last. sdsctl's physical tests on an SDS200 over the network and an SDS100 over USB serial, both on firmware 1.26.01, found that the radio ends the push after roughly three minutes. ◔ [SDSCTL docs/tui.md] [SDSCTL docs/supported-models.md] sdsctl therefore renews the push every 120 s, warns when no parsed document has arrived for 3 s by default, and attempts recovery after 10 s, at most once a minute. ◔ [SDSCTL docs/tui.md] [SDSCTL docs/daemon-runtime.md] The stall has not been tested on the owner's SDS100 on 1.23.15.

### Uniden's keep-alive practice

Uniden's RH-536HP remote-head client for the BCDx36HP line keeps its session alive with timers. ◔ [RH536 Form2.cs] [RH536 Form2.Designer.cs] [RH536 RemoteCommand.cs]

| When | What it sends |
|---|---|
| At start | `PSI,150` |
| PSI watchdog, 5 s, restarted by every document received | `PSI,150` again when it fires |
| Every 10 s | `ALV` |
| On close | `PSI,0` |

The watchdog re-arms the push after 5 s of silence, so a stall like the one sdsctl measured would cost that client only a few seconds. ? inferred from the timers above

Two commands can serve as a keep-alive, and they behave differently.

| Command | Behaviour | How known |
|---|---|---|
| [`KAL`](./commands/KAL.md) | documented in V2.00 as sending no response | ◐ [RC2 p.12] |
| `KAL` on real radios | silent on an SDS150 1.00.37; `ERR` on an SDS200E running 1.23.15 | ≠ [WEB github/readmes/albeebe_radiocli_research_protocol.md] [WEB github/2E0LXY_SDS200.html] |
| [`ALV`](./commands/ALV.md) | undocumented; answers OK to any argument, with no change across 14 state reads | ● SDS100 1.23.15 [RESEARCH undocumented-commands.md] |

No spec states an inactivity timeout, and no source reports a session dropping for lack of traffic. ◐ [RC2 p.12] An empty line is no keep-alive: it answers `ERR`. ◔ [WEB radioreference-forums/sds100-putty-385843-p1.html]

A client that wants a steady stream can combine these: start with `PSI,<interval>`, re-arm on a watchdog or every 120 s, and on close send `PSI,0` and drain. ? inferred from [SDSCTL docs/daemon-runtime.md] [RH536 Form2.cs]

## AST: the analysis modes

`AST` is a mode switch onto a push channel rather than a request with a reply. ◐ [RC2 pp.28-34]

| Mode | Parameters | Output | Cadence | APR | SDS100 |
|---|---|---|---|---|---|
| `CURRENT_ACTIVITY` | site Index | `AST,<XML>,` with `CurrentActivity` rows | 200 ms | yes | ● about 5 documents a second [RADIO 2026-09-29 fw 1.23.15] |
| `LCN_MONITOR` | site Index | XML with `LcnMonitor` rows | 1 s | yes | ◐ listed |
| `ACTIVITY_LOG` | site Index | text lines | per event | yes | ◐ listed |
| `LCN_FINDER` | site Index | XML with `LcnFinder` rows | 500 ms | no | ● `AST,ERR` for a site whose LCNs were known [RADIO 2026-09-28 fw 1.23.15] |
| `SYSTEM_STATUS` | site Index | `AST,OK`; data in the `SystemStatus` element | none | yes | ● no pushed frames in 299 samples [RADIO 2026-09-29 fw 1.23.15] |
| `BAND_SCOPE` | centre, span, step, modulation | `AST,BAND_SCOPE,<freq>,<level>` lines | 10 ms | no | ◐ removed |
| `RAW_DATA_OUTPUT` | frequency, modulation, filter, attenuator | binary samples, USB only | continuous | yes | ◐ removed |
| `RF_POWER_PLOT` | frequency, modulation, sample rate | `AST,OK`; data in `RfPowerPlot` | none | yes | ◐ removed |

Modes, parameters and cadences ◐ [RC2 pp.28-34]. The "Removed in SDS100" overlays are in every SDS spec that reaches those pages, from the first in 2018; no spec says whether the SDS200 or SDS150 keep the three modes. ◐ [RC001 p.34] [RC200 pp.30-32] [RC2 pp.32-34] In 2018 an SDS100 answered `AST,ERR` to `BAND_SCOPE` and `RF_POWER_PLOT`, and a BCD436HP answered `AST,OK` to `BAND_SCOPE` but sent nothing. ◔ [WEB radioreference-forums/sds100-protocol-docs-373083-p2.html] Mark's guide mentions a Power Plot under Analyze on the SDS100 and SDS200, yet the SDS100 front panel offers only System Status and LCN Finder. ≠ [MARKS SDS_100_200#Using Analyze] [MAN pp.53-54] [RADIO 2026-09-29 fw 1.23.15]

### Before starting

Enter scan mode first so the database is loaded, then take the site Index from `GLT` or `GSI`. ◐ [RC2 pp.28, 31-32] The site and its system must be enabled for scanning. ◔ [MARKS SDS_100_200#Using Analyze] [WEB radioreference-forums/sds100-protocol-docs-373083-p2.html] An `AST` with an empty mode, `AST,,`, streams empty `<AST>` documents until `APR` is sent. ◔ [WEB radioreference-forums/sds100-protocol-docs-373083-p2.html]

### While it runs

An analysis screen reports `V_Screen="analyze"` and drops the list, system, department and site from the document, through a pause as well. ● [RADIO 2026-09-28 fw 1.23.15] During `SYSTEM_STATUS` the Mode stayed Trunk Scan with screen `analyze_system_status`; whether the `SystemStatus` element then appeared was not recorded. ● [RADIO 2026-09-29 fw 1.23.15] On an SDS150 that element never appeared. ◔ [WEB github/readmes/albeebe_radiocli_research_protocol.md]

The XML streams carry no mode token: only the row element name (`CurrentActivity`, `LcnMonitor`, `LcnFinder`) says which analysis produced a document, while `ACTIVITY_LOG` and `BAND_SCOPE` lines carry their mode. ◐ [RC2 pp.28-33] Because replies are matched by name, a running stream's next frame can satisfy a wait for `AST,OK`, so pause or leave one analysis before starting another. ? inferred from the framing

The cadences can outrun a serial line. A 32-row Current Activity document is about 2.9 KB, so 200 ms gives about 14.7 KB/s, above the 11.5 KB/s a 115200 8N1 line carries. ? computed from the printed sample [RC2 p.28] Over USB the configured baud rate is generally not enforced. ? inferred

### Leaving

Soft key 1 (`KEY,A,P`) returns the radio to scanning; from a paused analysis that took 0.10 s. ● [RADIO 2026-09-28 fw 1.23.15] It is the only known exit for `LCN_FINDER` and `BAND_SCOPE`, which `APR` does not list. ◐ [RC2 p.34]

### The XML rows

| Row | Attributes | How known |
|---|---|---|
| `CurrentActivity` | `LCN`, `Freq`; control channels add `SystemID` (hex) and `SiteID`; voice channels add `TGID`, `UnitID`, `MOD` (Analog, Digital, Encrypted); all carry `TgidType` (Control Channel, Encrypted, Patch, Unknown, TGID, I-CALL) | ◐ [RC2 p.28] |
| `LcnMonitor` | `LCN`, `Freq`, `ReceiveStaus` (the spec's spelling), 1 or 0 | ◐ [RC2 p.28] |
| `LcnFinder` | `Freq` and a 30-digit `AccuracyStatus`: 0 unknown, 1-4 levels, 5 found, 6 disabled; a final row carries `Condition`, Searching or All Lcn Found | ◐ [RC2 p.32] |

The spec never says what the 30 positions are. Its example fits position *n* being the confidence that the frequency is LCN *n*+1: the first row reads found for LCN 1 and disabled for the rest. ? inferred from the example [RC2 p.32] The printed examples have faults a parser must not copy: one row spells `Tgidype`, and the `LcnFinder` rows lack their closing `/>`. ◐ [RC2 pp.28, 32]

On the front panel LCN Finder serves EDACS, LTR, MotoTRBO and DMR Tier III systems, and saving its result overwrites existing LCNs. ◐ [MAN pp.53-54] It is statistical: it needs voice traffic, resets if the control channel is lost for more than 10 s, and can make false finds on busy sites. ◔ [MARKS SDS_100_200#Using Analyze]

### The removed modes

Band Scope's span and step units are unlabelled. The first SDS spec labels the same series 0.2-200 MHz and 5-100 kHz, so span is in kHz, step is in 10 Hz units, and `833` means 8.33 kHz. ? inferred from [RC001 p.24] [RC2 p.33]

Raw Data Output sends 10-bit signed discriminator samples, each split into a high byte whose top bits are `100` and a low byte whose top bits are `000`. ◐ [RC2 p.33] A low byte can equal CR or LF, so a line reader cannot decode the stream. ? inferred from the packing The spec restricts it to the USB port and asks for a pause before any other command. ◐ [RC2 p.33]

RF Power Plot fills `RfPowerPlot` with 34 bins of 0-100 at a 100, 200, 400 or 800 ms sample rate. ◐ [RC2 pp.22-23, 34]

## APR: pause and resume

[`APR`](./commands/APR.md)`,<mode>` answers `APR,OK` and takes one of six modes: `SYSTEM_STATUS`, `RF_POWER_PLOT`, `CURRENT_ACTIVITY`, `LCN_MONITOR`, `ACTIVITY_LOG`, `RAW_DATA_OUTPUT`. ◐ [RC2 p.34] There is no state flag and no query, so it acts as a toggle and should not be retried automatically. ? inferred from the single form [RC2 p.34] In 2018 `APR,1`, which is not a mode name, stopped an `AST,,` stream, which suggests the argument is not checked. ◔ [WEB radioreference-forums/sds100-protocol-docs-373083-p2.html]

## The activity log

Each event is one line: `AST,ACTIVITY_LOG,<time>,<data>,<message>,<description1>,...`, with the time as `MM/DD/YYYY hh:mm:ss`, the raw control-channel data, a message name, and up to five description fields that depend on the message. ◐ [RC2 p.29] The mode answers `NG` while the clock is only temporary. ◐ [RC2 p.29]

| Family | Raw data | Messages | How known |
|---|---|---|---|
| Motorola | `cmd/prv/id` (cmd 0-1023) | 13: grants, updates, patches, system and site ID, receive error | ◐ [RC2 p.29] |
| P25 Standard | opcode byte and 12 TSBK bytes, hex | 53, about 20 with decoded fields | ◐ [RC2 pp.29-30] |
| EDACS | 28 bits, hex | 9 | ◐ [RC2 pp.30-31] |
| LTR | `area/goto/home/id/free` | 3 | ◐ [RC2 p.31] |
| DMR, MotoTRBO | `opcode/fid/id/ch/slot/prv/emergency`; fid 00 DMR, 06 Connect Plus, 10 Capacity Plus | 14 | ◐ [RC2 p.31] |
| NXDN | `call type/home ch/id/ch/prv/emergency` | 12 | ◐ [RC2 pp.31-32] |

The 2015 plan had only the first four families; DMR arrived in BCDx36HP spec 1.04 and NXDN in 1.05. ◐ [PLAN017 p.29] [X36 p.2] Every message, its description fields and their radix are in the data package. [data package xml/AST.json] The printing faults (a P25 row with another message's fields, `opecode`, no line terminator) are on [Errata](./errata.md).

## The waterfall: PWF, GWF, GW2

The waterfall is a paid feature on the SDS100 and SDS200, unlocked with a licence key under Settings, Upgrade. ◐ [WEB uniden-info/manuals/SDS100Waterfallom.pdf p.1] The owner's SDS100 has no key, so nothing here is measured on it. Frame context comes from `GST` (mode, marker, centre, lower, upper, FFT area) and from the `WaterfallBand` and `WaterfallSettings` elements: spans from 360 kHz to 17.28 MHz, gain Auto or 0-15. ◐ [RC2 pp.11, 23] `JPM` gained a `WF_MODE` target in V1.02. ◐ [RC200 p.8]

| Command | Documented | Observed | How known |
|---|---|---|---|
| [`PWF`](./commands/PWF.md) | `PWF,<type>,<on/off>` turns on a push of frames ending in a trailing comma; type 1 is the displayed FFT of 240 values | SDS200 1.26.01 over the network: `PWF,OK` and no push; SDS150: OK both ways, nothing with the waterfall closed | ≠ [RC2 p.11] [SDSCTL docs/daemon-waterfall.md] [WEB github/readmes/albeebe_radiocli_research_protocol.md] |
| [`GWF`](./commands/GWF.md) | one frame of 240 comma-separated values; type 1 printed in V1.02 | one frame per request: 240 lowercase hexadecimal values and a trailing comma; polled every 250 ms, about 4 frames a second | ◐ [RC200 p.12] ◔ [SDSCTL docs/daemon-waterfall.md] |
| [`GW2`](./commands/GW2.md) | the same frame as binary without separators, V2.00 only; the page under its heading prints `GWF` | `GW2,1,ON` answered `ERR` in 31.8 ms on an SDS200 1.26.01, 2026-08-31 | ≠ [RC2 pp.3, 11-12] [SDSCTL docs/advanced-protocol-research.md] |

sdsctl's working sequence on the SDS200 is: read `GST`, send `PWF,1,ON`, then `GWF,1,ON` every 250 ms; on release `GWF,1,OFF` then `PWF,1,OFF`. ◔ [SDSCTL docs/daemon-waterfall.md] Whether `PWF` pushes on any model, firmware or transport, or only arms `GWF`, is open. Nothing documents the value units, the cadence or the spelling of the on/off token. ◐ [RC2 p.11] A binary `GW2` frame could contain CR or LF bytes, so it would have to be read by length, not by line. ? inferred

## What has been measured

| Stream | Owner's SDS100 1.23.15 | Other radios | Documents only |
|---|---|---|---|
| `PSI` | ● `PSI,n` every n ms down to `PSI,1`, `PSI,0` stops, second field ignored, `GSI` intact meanwhile (2026-10-05) | ◔ SDS150 interval and rate; SDS100 and SDS200 1.26.01 three-minute stall | grammar undefined |
| `ALV`, `KAL` | ● `ALV` OK to anything | ◔ `KAL` silent on SDS150, `ERR` on SDS200E | `KAL` no response |
| `AST` Current Activity, System Status, LCN Finder | ● rate, no frames, refusal | | ◐ |
| `AST` LCN Monitor, Activity Log | not exercised | | ◐ |
| `AST` removed modes | | ◔ `AST,ERR` on SDS100 in 2018 | ◐ |
| `APR` | used before leaving; exchange not logged | ◔ `APR,1` stops `AST,,` | ◐ |
| `PWF`, `GWF`, `GW2` | no licence key | ◔ SDS200 1.26.01, SDS150 | ◐ |
