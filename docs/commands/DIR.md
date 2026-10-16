# `DIR` — Directory listing of the SD card (refused outside program mode)

Lists a path on the SD card as an XML DirInfo document of DIR and FILE entries. Measured on the SDS100 (1.23.15) inside program mode; outside it the SDS answers NG.

| | |
|---|---|
| Protocol | remote |
| Status | preliminary |
| Confidence | measured |
| Documented in | PLAN017 0.17 |
| Effect (worst form) | read-only |
| Reply classes seen | `xml`, `CMD,NG` |

## Models

| Model | Availability | Firmware | Note |
|---|---|---|---|
| SDS100 | ● measured | 1.23.15 | DIR,/BCDx36HP answered DIR,<XML> inside program mode (2026-10-04); NG outside it (1.03.01, 1.23.15) |
| SDS150 | ◔ reported |  | radiocli: DIR,NG, the first command seen refusing with NG rather than ERR |
| BCD436HP | × absent | 1.28.15 | Answers NG (no program mode to enter), measured 2026-10-06 |
| BCD536HP | ◐ documented |  | PLAN017; marked Delete; absent from V1.05 |

## Forms

### `DIR,<path>` (main)

Effect: **read-only**. Requires: program-mode

| Field | Shape | | Meaning |
|---|---|---|---|
| `path` | path | required | up to 260 characters, e.g. /BCDx36HP/... |

Reply: `DIR,<XML>` (XML document DirInfo)

Reply: `DIR,NG`

- Measured form: DIR,/BCDx36HP (forward slashes, a leading slash, no trailing slash) answered DIR,<XML> with a DirInfo document.
- Each entry is <DIR Name Date/> or <FILE Name Date Size/>; Date is YYYY/MM/DD_HH:MM:SS, Size in bytes (files only). Lines end in CR and are indented two spaces.
- Entries come in the card's directory order, not sorted, and include dot entries and macOS ._ files.
- On the SDS it answers NG outside program mode; NG means invalid at this time.

## History

- **RC Plan v0.17 (2015)**: Planned for the BCDx36HP and marked 'Delete' in the plan's index; absent from every published spec.

## Measured

| Date | Model / firmware | Sent | Received | Note |
|---|---|---|---|---|
| 2026-10-06 | BCD436HP 1.28.15 | `DIR,/  DIR,//  DIR,\BCDx36HP  DIR,/BCDx36HP/favorites_lists` | `NG` | No program mode on the x36. (RESEARCH uniden_rosettastone tools/filexfer/FINDINGS.md) |

## Notes

- Behind PRG, which has no working exit on the SDS but a power cycle.
- The scanner-manager wiki (2026) says SD file I/O is impossible in Serial mode, and its probes never send PRG; measured here 2026-10-04 that DIR, FPR and FRX read the card inside program mode.

## Sources

- RESEARCH undocumented-commands.md
- WEB radioreference-forums/sds100-protocol-docs-373083-p1.html (rbn's command sieve, fw 1.03.01)
- RESEARCH rosetta.md#dir
- PLAN017 p.10
- WEB github/readmes/albeebe_radiocli_research_protocol.md
- RESEARCH sources/rbn-sieve-fw10301.json
- RESEARCH hub/notes/web-serial-and-hidden.md
- RADIO 2026-10-04 fw 1.23.15 (owner's SDS100, inside program mode (after PRG), through RadioFreq's console)
- WEB github/disturbedkh_scanner-manager_wiki/RE-USB-Modes.md (scanner-manager wiki (fetched 2026-10-04; SDS100 MAIN 1.26.01, SUB 1.03.15))
