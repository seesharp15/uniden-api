/**
 * The emulated radio's recordings and the audio feed (AUF) that hands them over, as measured on an SDS100
 * 1.23.15 (2026-10-05, docs/commands/AUF.md): each call is a RIFF WAVE file of 8 kHz 16-bit mono PCM whose
 * LIST INFO chunk names where it came from (IART system, IGNR department, INAM channel, ISBJ favorites list,
 * ICRD start time yyyyMMddHHmmss, IPRD BCDx36HP), then a 2048-byte unid chunk, then the audio. The feed sends
 * it in 2048-byte blocks as hex, each line tab-separated and ending in its byte sum modulo 65536.
 */
/** Samples a second: a 3-second call was 53,880 bytes, about 16,000 a second of 16-bit audio (measured). */
export declare const SAMPLE_RATE = 8000;
/** Bytes a DATA reply carries (SDS100: 2048, sent as 4096 hex characters). */
export declare const AUF_BLOCK = 2048;
/** Recordings kept waiting for the feed; past this the oldest goes, as a full replay memory would. */
export declare const MAX_RECORDINGS = 20;
/** Where a call came from, as its WAV names it. */
export interface CallDetails {
    list: string;
    system: string;
    department: string;
    channel: string;
    /** The channel's frequency in MHz, when it has one. */
    frequency?: string;
}
/**
 * The audio of an emulated call: 16-bit little-endian mono PCM at SAMPLE_RATE, or null for silence. Its
 * length sets how long the call lasts.
 */
export type CallAudio = (call: CallDetails) => Uint8Array | null;
/** A recording waiting in the radio's inner memory for the feed. */
export interface Recording {
    /** The radio's name for it: the time it started, 2026-10-05_21-51-47.wav. */
    name: string;
    /** When it ended, MM/dd/yyyy HH:mm:ss. */
    date: string;
    bytes: Uint8Array;
}
export declare const recordingName: (d: Date) => string;
export declare const recordingDate: (d: Date) => string;
/** Silence lasting `seconds`. */
export declare const silence: (seconds: number) => Uint8Array;
/** The call as the radio records it: RIFF WAVE with its LIST INFO and unid chunks before the audio. */
export declare function recordingFile(call: CallDetails, startedAt: Date, pcm: Uint8Array): Uint8Array;
/** A tab-layer AUF reply: the fields after AUF, a tab, and the byte sum of everything before it modulo 65536. */
export declare function aufReply(...fields: string[]): string;
/**
 * The radio's side of the feed. STS turns it on (only while scanning) or off; INFO names the oldest
 * recording and INFO ACK opens its transfer (no reply), INFO CAN drops it (no reply); DATA sends block 1
 * and each DATA ACK the next, then EOT, and the DATA ACK after EOT deletes the file (no reply); NAK sends
 * the block again; CAN ends the transfer and keeps the file. An INFO while one is offered or sending answers
 * NG until the feed is turned off and on, which keeps every file (a peek relies on that).
 */
export declare class AudioFeed {
    on: boolean;
    readonly waiting: Recording[];
    private offered;
    private sending;
    /** A call that just ended, kept while the feed is on. */
    record(call: CallDetails, startedAt: Date, endedAt: Date, pcm: Uint8Array): void;
    /** One AUF line's fields (after AUF, before the checksum) to its reply, or null for none. `scanning`: STS ON is refused otherwise. */
    reply(fields: string[], scanning: boolean): string | null;
    private drop;
}
//# sourceMappingURL=audio.d.ts.map