# `AUF` — HomePatrol audio feed (tab-separated, checksummed)

Audio-feeding sub-commands that hand the radio's inner (replay) recordings to a controller file by file, deleting each after it is sent. Frames are tab-separated and end in a decimal byte-sum checksum.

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
| SDS100 | ≠ conflicting | 1.23.15 | the layer is present; bare AUF answers AUF<TAB>ERR<TAB>471; Uniden's HomePatrol Audio Feeding Sample Program connected but received no files |
| SDS150 | ◔ reported |  | radiocli: AUF<TAB>ERR<TAB>471 |
| HP-1 | ◐ documented |  | STS, INFO, DATA documented in HP1 V2.05; scan mode only |

## Forms

### `AUF	STS	<sum>` (sts)

Effect: **setting**. Requires: scan-mode, hp-checksum-off

| Field | Shape | | Meaning |
|---|---|---|---|
| `status` | enum {ON, OFF} | optional |  |

Reply: `AUF	STS	<status>	<sum>`

Reply: `AUF	STS	OK	<sum>`

Reply: `AUF	STS	NG	<sum>`

- Get or set the audio-feeding function ON/OFF. HP-1 scan mode. While it is on, REPLAY and USER REC are disabled.

### `AUF	INFO	<sum>` (info)

Effect: **read-only**. Requires: scan-mode, hp-checksum-off

Reply: `AUF	INFO	<file_name>	<file_size>	<timestamp>	<sum>`

Reply: `AUF	INFO				<sum>`

Reply: `AUF	INFO	NG	<sum>`

- Name, size and timestamp of the next file in INNER REC; the controller answers ACK, NAK or CAN. Works only when AUF STS is ON.

### `AUF	DATA	<sum>` (data)

Effect: **destructive**. Requires: scan-mode, hp-checksum-off

Reply: `AUF	DATA	<blk 1-255>	<4096 bytes>	<sum>`

Reply: `AUF	DATA	EOT	<sum>`

Reply: `AUF	DATA	CAN	<sum>`

- Sends the file in 4096-byte blocks; the controller answers ACK, NAK <blk> or CAN; EOT ends a file.
- Each file is deleted from INNER REC once it is sent, so feeding destroys the radio's own recordings. Works only when AUF STS is ON.

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-09-28 | SDS100 1.23.15 | `AUF` | `AUF<TAB>ERR<TAB>471` | 471 is the decimal byte sum of AUF<TAB>ERR<TAB>, not an error code. The owner's 'constant 471' was the checksum of an unchanging ERR reply. AUF, with a comma answers bare ERR. (RESEARCH sources/sds100-observed.json) |

## Errata

- Designed for the HP-1; on the SDS100 Uniden's own sample program connected but received no audio files, so the SDS may not implement the feed.

## Notes

- Frame: AUF<TAB><SUB><TAB>[args<TAB>...]<SUM><CR>, the same tab layer as RMT.
- On the SDS100 a frame needs a correct checksum or cdb,M,0.
- Open: does AUF<TAB>STS<TAB>ON with a correct checksum succeed on the SDS100?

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
