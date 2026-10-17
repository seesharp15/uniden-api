# Fixtures

Synthetic scenarios and language-neutral test vectors, each with the generator that
produces it. A test proves every committed fixture equals its generator's output, so a
fixture can never be edited by hand into something no radio would send.

Nothing here comes from a real radio's card or from an owner's lists. Hardware-shaped
vectors are recorded with the library's recorder, which strips the serial number,
location, zip code and owner information before writing.

`vectors/framing.json` and `vectors/scan-state.json` are the language-neutral test vectors. `sessions/sds100-first-session.json` is a session recorded from the emulator on a frozen clock by `scripts/record-session.ts`; `test/conformance/session.test.ts` proves it equals a fresh recording and replays every session in `sessions/` through the library byte for byte. `scripts/record-hardware-session.ts` records the same script from a radio into `sessions/<model>-hardware-session.json`; it replaces any serial-shaped number with zeros, and the names the radio shows are reviewed before the file is committed.
