# `RMT` — HomePatrol remote command family (tab-separated, checksummed)

Carrier command for the HomePatrol-1 remote sub-commands: status, program mode, holds and stepping, favorites load, raw data output, volume, squelch, attenuation, mode jump, replay, record, mute and avoids. Frames are tab-separated and end in a decimal byte-sum checksum.

| | |
|---|---|
| Protocol | hp-tab |
| Status | undocumented |
| Confidence | documented |
| Documented in | HP1 2.05 |
| Effect (worst form) | setting |
| Reply classes seen | `tab`, `ERR` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ≠ conflicting | 1.23.15 | the layer is present; bare RMT answers RMT<TAB>ERR<TAB>494; MODEL and VERSION both return the model; other sub-commands untested |
| SDS150 | ◔ reported |  | radiocli: RMT<TAB>ERR<TAB>494 |
| HP-1 | ◐ documented |  | all sub-commands documented in HP1 V2.05 (needs the Extreme upgrade) |

## Forms

### `RMT	STATUS	<sum>` (status)

Effect: **read-only**. Requires: scan-mode, hp-checksum-off

Reply: `RMT	STATUS	<freq/tgid>	<mode>	<att>	<ctcss/dcs>	<p25nac>	<svc_tag>	<name1>	<name2>	<name3>	<sql>	<mute>	<sig_lev>	<name4>	<name5>	<sys_avoid>	<dept_avoid>	<chan_avoid>	<sum>`

Reply: `RMT	STATUS	NG	<sum>`

- HP-1 scan mode. Current status in one tab-framed line: freq/TGID (MHz with a decimal point), modulation, attenuation, CTCSS/DCS code 0-231, P25 NAC, service type id, system/department/channel names, squelch 0/1, mute 0/1, signal 0-4, favorites list name, unit id name, and the system/department/channel avoid flags.
- Close to the undocumented GLG on the SDS.

### `RMT	PRG	<sum>` (prg)

Effect: **reversible**. Requires: scan-mode, hp-checksum-off

Reply: `RMT	PRG	OK	<sum>`

Reply: `RMT	PRG	NG	<sum>`

- Enter the remote program mode. HP-1 scan mode only. Untested on the SDS.

### `RMT	EPG	<sum>` (epg)

Effect: **reversible**. Requires: program-mode, hp-checksum-off

Reply: `RMT	EPG	OK	<sum>`

Reply: `RMT	EPG	NG	<sum>`

- Exit the remote program mode. HP-1 program mode only. Untested on the SDS.

### `RMT	MODEL	<sum>` (model)

Effect: **read-only**. Requires: hp-checksum-off

Reply: `RMT	MODEL	<model>	<sum>`

- Model name; HP-1 answers 'HomePatrol-1'. HP-1 all modes.
- On the SDS100 (owner) both MODEL and VERSION returned RMT<TAB>MODEL<TAB>SDS100<TAB>1018, where 1018 is the decimal byte-sum checksum of the bytes before it.

### `RMT	VERSION	<sum>` (version)

Effect: **read-only**. Requires: hp-checksum-off

Reply: `RMT	VERSION	<fw>	<db>	<help>	<sum>`

Reply: `RMT	MODEL	<model>	<sum>`

- Firmware, HPDB and help-file versions. HP-1 all modes.
- On the SDS100 it returned the model reply instead, so it may be a firmware quirk or may need another argument.

### `RMT	SHOLD	<sum>` (shold)

Effect: **setting**. Requires: scan-mode, hp-checksum-off

Reply: `RMT	SHOLD	<status>	<sum>`

Reply: `RMT	SHOLD	OK	<sum>`

Reply: `RMT	SHOLD	NG	<sum>`

- Get or set the system hold ON/OFF. HP-1 scan mode.

### `RMT	DHOLD	<sum>` (dhold)

Effect: **setting**. Requires: scan-mode, hp-checksum-off

Reply: `RMT	DHOLD	<status>	<sum>`

Reply: `RMT	DHOLD	OK	<sum>`

Reply: `RMT	DHOLD	NG	<sum>`

- Get or set the department hold ON/OFF. HP-1 scan mode.

### `RMT	CHOLD	<sum>` (chold)

Effect: **setting**. Requires: scan-mode, hp-checksum-off

Reply: `RMT	CHOLD	<status>	<sum>`

Reply: `RMT	CHOLD	OK	<sum>`

Reply: `RMT	CHOLD	NG	<sum>`

- Get or set the channel hold ON/OFF. HP-1 scan mode.

### `RMT	SNEXT	<sum>` (snext)

Effect: **reversible**. Requires: scan-mode, hp-checksum-off

Reply: `RMT	SNEXT	OK	<sum>`

Reply: `RMT	SNEXT	NG	<sum>`

- Step to the next system. HP-1 scan mode. The reply carries no data; read the new position with RMT STATUS.

### `RMT	SPREV	<sum>` (sprev)

Effect: **reversible**. Requires: scan-mode, hp-checksum-off

Reply: `RMT	SPREV	OK	<sum>`

Reply: `RMT	SPREV	NG	<sum>`

- Step to the previous system. HP-1 scan mode. The reply carries no data; read the new position with RMT STATUS.

### `RMT	DNEXT	<sum>` (dnext)

Effect: **reversible**. Requires: scan-mode, hp-checksum-off

Reply: `RMT	DNEXT	OK	<sum>`

Reply: `RMT	DNEXT	NG	<sum>`

- Step to the next department. HP-1 scan mode. The reply carries no data; read the new position with RMT STATUS.

### `RMT	DPREV	<sum>` (dprev)

Effect: **reversible**. Requires: scan-mode, hp-checksum-off

Reply: `RMT	DPREV	OK	<sum>`

Reply: `RMT	DPREV	NG	<sum>`

- Step to the previous department. HP-1 scan mode. The reply carries no data; read the new position with RMT STATUS.

### `RMT	CNEXT	<sum>` (cnext)

Effect: **reversible**. Requires: scan-mode, hp-checksum-off

Reply: `RMT	CNEXT	OK	<sum>`

Reply: `RMT	CNEXT	NG	<sum>`

- Step to the next channel. HP-1 scan mode. The reply carries no data; read the new position with RMT STATUS.

### `RMT	CPREV	<sum>` (cprev)

Effect: **reversible**. Requires: scan-mode, hp-checksum-off

Reply: `RMT	CPREV	OK	<sum>`

Reply: `RMT	CPREV	NG	<sum>`

- Step to the previous channel. HP-1 scan mode. The reply carries no data; read the new position with RMT STATUS.

### `RMT	HFAV	<index>	<sum>` (hfav)

Effect: **setting**. Requires: program-mode, hp-checksum-off

| Field | Shape | | Meaning |
|---|---|---|---|
| `index` | int 0–256 | required | 0 = HPDB, 1-256 = favorites list |

Reply: `RMT	HFAV	<index>	<status>	<name>	<sum>`

Reply: `RMT	HFAV	<index>	OK	<sum>`

Reply: `RMT	HFAV	<index>	NG	<sum>`

- Get or set the load status of the HPDB (index 0) or a favorites list (1-256), ON/OFF, with its name. HP-1 program mode.
- If all favorites lists and the full database are off when program mode is left, the full database is turned on automatically.

### `RMT	SFREQ	<sum>` (sfreq_get)

Effect: **reversible**. Requires: hp-checksum-off

Reply: `RMT	SFREQ	OK	<sum>`

Reply: `RMT	SFREQ	NG	<sum>`

- Raw data output control. From scan mode it jumps the radio to raw data output mode; other commands then work only in that mode. HP-1.

### `RMT	SFREQ	<freq>	<mode>	<att>	<filter>	<sum>` (sfreq_set)

Effect: **reversible**. Requires: hp-checksum-off

| Field | Shape | | Meaning |
|---|---|---|---|
| `freq` | freq-hz | required |  |
| `mode` | string | required |  |
| `att` | string | required |  |
| `filter` | string | required |  |

Reply: `RMT	SFREQ	OK	<sum>`

Reply: `RMT	SFREQ	NG	<sum>`

- Set the raw-data frequency (1 Hz units), modulation AUTO/AM/FM/NFM, global attenuation ON/OFF and filter ON/OFF (filter added in V2.05).

### `RMT	SFREQ	START	<sum>` (sfreq_start)

Effect: **reversible**. Requires: hp-checksum-off

Reply: `(no response)`

- Start raw data output; no response. The output is 10-bit signed discriminator samples packed two bytes each; the HPe-rc client reads the stream as 38,400 Hz 16-bit mono audio.

### `RMT	SFREQ	STOP	<sum>` (sfreq_stop)

Effect: **reversible**. Requires: hp-checksum-off

Reply: `(no response)`

- Stop raw data output; no response.

### `RMT	VOL	<sum>` (vol)

Effect: **setting**. Requires: hp-checksum-off

| Field | Shape | | Meaning |
|---|---|---|---|
| `level` | int 0–15 | optional |  |

Reply: `RMT	VOL	<level>	<sum>`

Reply: `RMT	VOL	OK	<sum>`

Reply: `RMT	VOL	NG	<sum>`

- Get or set the volume 0-15. HP-1 all modes.

### `RMT	SQL	<sum>` (sql)

Effect: **setting**. Requires: hp-checksum-off

| Field | Shape | | Meaning |
|---|---|---|---|
| `level` | int 0–15 | optional |  |

Reply: `RMT	SQL	<level>	<sum>`

Reply: `RMT	SQL	OK	<sum>`

Reply: `RMT	SQL	NG	<sum>`

- Get or set the squelch 0-15. HP-1 all modes.

### `RMT	GATT	<sum>` (gatt)

Effect: **setting**. Requires: scan-mode, hp-checksum-off

Reply: `RMT	GATT	<status>	<sum>`

Reply: `RMT	GATT	OK	<sum>`

Reply: `RMT	GATT	NG	<sum>`

- Get or set global attenuation ON/OFF. HP-1 scan mode.

### `RMT	JPM	<index>	<sum>` (jpm)

Effect: **reversible**. Requires: hp-checksum-off

| Field | Shape | | Meaning |
|---|---|---|---|
| `index` | enum {SCN_MODE, REP_MODE} | required |  |

Reply: `RMT	JPM	OK	<sum>`

Reply: `RMT	JPM	NG	<sum>`

- Jump to SCN_MODE or REP_MODE. HP-1 all modes.

### `RMT	REP	<status>	<sum>` (rep)

Effect: **reversible**. Requires: hp-checksum-off

| Field | Shape | | Meaning |
|---|---|---|---|
| `status` | enum {NEXT, PREV, PAUSE, RESUME} | required |  |

Reply: `RMT	REC	OK	<sum>`

Reply: `RMT	REC	NG	<sum>`

- Replay control NEXT, PREV, PAUSE or RESUME. HP-1 replay mode. The reply is printed with the REC tag in the spec.
- HP-1 replay mode; not in the SDS requires enum, noted here.

### `RMT	REP_STATUS	<sum>` (rep_status)

Effect: **read-only**. Requires: hp-checksum-off

Reply: `RMT	REP_STATUS	<status>	<freq/tgid>	<ctcss/dcs>	<p25nac>	<svc_tag>	<name1>	<name2>	<name3>	<name4>	<name5>	<sum>`

- Replay status STOP or PLAY with freq/TGID, tone, NAC, service type and five names. HP-1 replay mode.

### `RMT	REC	<sum>` (rec)

Effect: **setting**. Requires: scan-mode, hp-checksum-off

Reply: `RMT	REC	<status>	<sum>`

Reply: `RMT	REC	OK	<sum>`

Reply: `RMT	REC	NG	<sum>`

- Get or set recording ON/OFF. HP-1 scan mode.

### `RMT	MUTE	<sum>` (mute)

Effect: **setting**. Requires: scan-mode, hp-checksum-off

Reply: `RMT	MUTE	<status>	<sum>`

Reply: `RMT	MUTE	OK	<sum>`

Reply: `RMT	MUTE	NG	<sum>`

- Get or set mute ON/OFF. HP-1 scan mode. Unless Default Mute is Permanent, the radio clears mute automatically.

### `RMT	SAVOID	<sum>` (savoid)

Effect: **setting**. Requires: scan-mode, hp-checksum-off

Reply: `RMT	SAVOID	<status>	<sum>`

Reply: `RMT	SAVOID	OK	<sum>`

Reply: `RMT	SAVOID	NG	<sum>`

- Get or set the current system avoid ON/OFF. HP-1 scan mode.

### `RMT	DAVOID	<sum>` (davoid)

Effect: **setting**. Requires: scan-mode, hp-checksum-off

Reply: `RMT	DAVOID	<status>	<sum>`

Reply: `RMT	DAVOID	OK	<sum>`

Reply: `RMT	DAVOID	NG	<sum>`

- Get or set the current department avoid ON/OFF. HP-1 scan mode.

### `RMT	CAVOID	<sum>` (cavoid)

Effect: **setting**. Requires: scan-mode, hp-checksum-off

Reply: `RMT	CAVOID	<status>	<sum>`

Reply: `RMT	CAVOID	OK	<sum>`

Reply: `RMT	CAVOID	NG	<sum>`

- Get or set the current channel avoid ON/OFF. HP-1 scan mode.

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-10-01 | SDS100 1.23.15 | `RMT MODEL` | `RMT<TAB>MODEL<TAB>SDS100<TAB>1018` | 1018 is the decimal byte sum of RMT<TAB>MODEL<TAB>SDS100<TAB>, not an error code. (RESEARCH sources/owner-notes-2026-10-01.json) |
| 2026-09-28 | SDS100 1.23.15 | `RMT` | `RMT<TAB>ERR<TAB>494` | 494 is the byte sum of RMT<TAB>ERR<TAB>. Only the bare form is tab-framed; RMT, with a comma answers bare ERR. (RESEARCH sources/sds100-observed.json) |

## Errata

- The HP-1 spec calls the checksum '2 byte': the SDS100 sends the byte sum modulo 65536 as decimal digits (471, 494, 1018; AUF DATA replies wrap).
- RMT VERSION should return firmware, HPDB and help versions, but the SDS100 returned the model.

## Notes

- Frame: RMT<TAB><SUB><TAB>[args<TAB>...]<SUM><CR>, where SUM is the decimal sum of every byte before it, including the last TAB, modulo 65536; replies split on tab and end the same way.
- On the SDS100 the field after the last tab is taken as the checksum and must be there: RMT<TAB>MODEL answers RMT<TAB>MODEL<TAB>ERR, RMT<TAB>MODEL<TAB>1 answers RMT<TAB>MODEL<TAB>SDS100<TAB>1018 (2026-10-05; whether cdb,M,0 was in effect is unknown); hence hp-checksum-off on the SDS-side requires.
- The HP-1 modes replay and raw-data-monitor have no value in the SDS requires enum and are noted per form.
- The SDS equivalents of the holds, stepping, volume, squelch, mode jump and avoids are the comma commands HLD, NXT, PRV, VOL, SQL, JPM, URC and AVD.
- Measured 2026-10-04 on the SDS100 (1.23.15), in program mode: RMT<TAB>EPG<TAB>481, RMT<TAB>MODEL<TAB>630, RMT<TAB>rbt and RMT<TAB>RBS all answered RMT<TAB>ERR<TAB>494 (the checksum of RMT<TAB>ERR<TAB>), so the layer is refused there; outside program mode not yet tried.

## Sources

- RESEARCH rosetta.md#rmt
- RESEARCH sources/owner-notes-2026-10-01.json
- HP1 p.5
- HP1 p.6
- HP1 p.7
- HP1 p.11
- HPERC hpe-rc.py
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH hub/catalog/serial.md
- RESEARCH undocumented-commands.md
- RESEARCH hub/notes/web-serial-and-hidden.md
- RADIO 2026-10-04 fw 1.23.15 (owner's SDS100, program-mode session through RadioFreq's console)
