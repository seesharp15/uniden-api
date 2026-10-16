# `AUF` — HomePatrol audio feed (tab-separated, checksummed)

Audio-feeding sub-commands that hand the radio's inner (replay) recordings to a controller file by file, deleting each after it is sent. Frames are tab-separated and end in a decimal byte-sum checksum (modulo 65536).

| | |
|---|---|
| Protocol | hp-tab |
| Status | undocumented |
| Confidence | documented |
| Documented in | HP1 2.05 |
| Effect (worst form) | destructive |
| Reply classes seen | `tab`, `ERR`, `data` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | Works (2026-10-05): STS ON, INFO, INFO ACK, DATA and DATA ACK fed a recording out block by block. Blocks are 2048 bytes (4096 hex characters); the checksum is the byte sum modulo 65536. |
| SDS150 | ◔ reported |  | radiocli: AUF<TAB>ERR<TAB>471 |
| BCD436HP | ● measured | 1.28.15 | Works as on the SDS100 (2026-10-06): STS ON answered STS OK 651; INFO names the next recording, oldest first; INFO CAN (no reply) drops it and moves to the next. In a menu STS, INFO and DATA answer NG. |
| HP-1 | ◐ documented |  | STS, INFO, DATA documented in HP1 V2.05; scan mode only |

## Forms

### `AUF	STS	<sum>` (sts)

Effect: **setting**. Requires: scan-mode, hp-checksum-off, replay-on

| Field | Shape | | Meaning |
|---|---|---|---|
| `status` | enum {ON, OFF} | optional |  |

Reply: `AUF	STS	<status>	<sum>`

Reply: `AUF	STS	OK	<sum>`

Reply: `AUF	STS	NG	<sum>`

- Get or set the audio-feeding function ON/OFF. HP-1 scan mode. While it is on, REPLAY and USER REC are disabled.

### `AUF	INFO	<sum>` (info)

Effect: **read-only**. Requires: scan-mode, hp-checksum-off, replay-on

Reply: `AUF	INFO	<file_name>	<file_size>	<timestamp>	<sum>`

Reply: `AUF	INFO				<sum>`

Reply: `AUF	INFO	NG	<sum>`

- Name, size and timestamp of the next file in INNER REC; the controller answers ACK, NAK or CAN. Works only when AUF STS is ON.
- The controller's INFO ACK gets no reply on the SDS100; DATA follows it.

### `AUF	DATA	<sum>` (data)

Effect: **destructive**. Requires: scan-mode, hp-checksum-off, replay-on

Reply: `AUF	DATA	<blk>	<block as hex>	<sum>`

Reply: `AUF	DATA	EOT	<sum>`

Reply: `AUF	DATA	CAN	<sum>`

- Sends the file in blocks; the controller answers ACK, NAK <blk> or CAN; EOT ends a file. HP-1: 4096-byte blocks; SDS100: 2048 bytes as 4096 hex characters, block 1 starting with the RIFF header.
- Each file is deleted from INNER REC once it is sent, so feeding destroys the radio's own recordings. Works only when AUF STS is ON.

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `AUF` | `AUF<TAB>ERR<TAB>471` | 471 is the decimal byte sum of AUF<TAB>ERR<TAB>, not an error code. The owner's 'constant 471' was the checksum of an unchanging ERR reply. AUF, with a comma answers bare ERR. (RESEARCH sources/sds100-observed.json) |
| 2026-10-05 | SDS100 1.23.15 | `AUF<TAB>STS<TAB>ON<TAB><sum>, AUF<TAB>INFO<TAB><sum>, AUF<TAB>INFO<TAB>ACK<TAB><sum>, AUF<TAB>DATA<TAB><sum>, AUF<TAB>DATA<TAB>ACK<TAB><sum>` | `AUF<TAB>STS<TAB>OK<TAB>651; AUF<TAB>INFO<TAB>2026-10-05_21-51-47.wav<TAB>53880<TAB>10/05/2026 21:51:50<TAB>3136; none; AUF<TAB>DATA<TAB>1<TAB><4096 hex><TAB>10260; blocks 2-5 alike` | The owner's hand console (uniden_rosettastone tools/console, capture 20261005-213203). 10260 is the byte sum 206868 modulo 65536. () |
| 2026-10-06 | BCD436HP 1.28.15 | `AUF<TAB>STS<TAB>ON, AUF<TAB>INFO, AUF<TAB>INFO<TAB>CAN` | `AUF<TAB>STS<TAB>OK<TAB>651; INFO 2026-10-06_19-58-11.wav 54200 ...; no reply to CAN, then the next file` | Captures 20261006-194206 to 194752. INFO CAN deletes the recording from the radio unsent. (RESEARCH uniden_rosettastone tools/filexfer/FINDINGS.md) |
| 2026-10-07 | SDS100 undefined | `AUF<TAB>INFO with Set Replay Duration at Off, then at 240 sec` | `no valid INFO while Off; valid INFO replies as soon as it was back on` | The feed hands out the replay (inner) recordings, so with replay off there are none. (OWNER RadioFreq session 2026-10-07) |

## Errata

- HP1 V2.05 sends DATA in 4096-byte blocks; the SDS100 sends 2048-byte blocks, as 4096 hex characters.

## Notes

- Frame: AUF<TAB><SUB><TAB>[args<TAB>...]<SUM><CR>, the same tab layer as RMT. SUM is the decimal byte sum of everything before it, modulo 65536 (DATA replies pass 65535).
- On the SDS100 the field after the last tab is always taken as the checksum: AUF<TAB>STS<TAB>ON is a read (ON is the checksum slot) and AUF<TAB>STS<TAB>ON<TAB><sum> sets it. A frame with no checksum field answers <SUB><TAB>ERR. A wrong value (1, ACK, empty) was accepted; whether cdb,M,0 was in effect then is unknown.
- Sequence measured on the SDS100 (2026-10-05), as HPe-rc runs it: STS ON (STS OK); INFO (file name, size, date); INFO ACK (no reply); DATA (block 1); DATA ACK for each next block until EOT; DATA ACK after EOT.
- A second INFO before INFO ACK answers INFO NG. After a muddled exchange INFO answered ERR until STS OFF then STS ON, which clears it.
- Each file is a RIFF WAVE whose LIST INFO chunk carries the recording's context: IART system, IGNR department, INAM channel, ISBJ favorites list, ICRD time (yyyyMMddHHmmss), ISRC NAC and slot, ITCH unit ID, IPRD BCDx36HP; then IKEY (binary) and a 2048-byte unid chunk before the audio.
- Needs the radio's replay recording on: with Settings > Replay Options > Set Replay Duration at Off (a firmware update reset it so), INFO gave no valid answer and nothing was fed; set back to 240 sec, INFO answered at once (the owner, SDS100, 2026-10-07).

## Sources

- RESEARCH rosetta.md#auf
- HP1 p.5
- HP1 p.16
- HP1 p.17
- HPERC hpe-rc.py
- RESEARCH sources/owner-notes-2026-10-01.json
- RADIO 2026-09-28 fw 1.23.15 (sds100-observed.json#AUF)
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH hub/catalog/serial.md
- RESEARCH undocumented-commands.md
