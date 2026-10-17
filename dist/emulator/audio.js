/**
 * The emulated radio's recordings and the audio feed (AUF) that hands them over, as measured on an SDS100
 * 1.23.15 (2026-10-05, docs/commands/AUF.md): each call is a RIFF WAVE file of 8 kHz 16-bit mono PCM whose
 * LIST INFO chunk names where it came from (IART system, IGNR department, INAM channel, ISBJ favorites list,
 * ICRD start time yyyyMMddHHmmss, IPRD BCDx36HP), then a 2048-byte unid chunk, then the audio. The feed sends
 * it in 2048-byte blocks as hex, each line tab-separated and ending in its byte sum modulo 65536.
 */
/** Samples a second: a 3-second call was 53,880 bytes, about 16,000 a second of 16-bit audio (measured). */
export const SAMPLE_RATE = 8000;
/** Bytes a DATA reply carries (SDS100: 2048, sent as 4096 hex characters). */
export const AUF_BLOCK = 2048;
/** Recordings kept waiting for the feed; past this the oldest goes, as a full replay memory would. */
export const MAX_RECORDINGS = 20;
const pad = (n, width = 2) => String(n).padStart(width, "0");
export const recordingName = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}.wav`;
export const recordingDate = (d) => `${pad(d.getMonth() + 1)}/${pad(d.getDate())}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
const stamp = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
/** Silence lasting `seconds`. */
export const silence = (seconds) => new Uint8Array(Math.max(1, Math.round(seconds * SAMPLE_RATE)) * 2);
/** The call as the radio records it: RIFF WAVE with its LIST INFO and unid chunks before the audio. */
export function recordingFile(call, startedAt, pcm) {
    const ascii = (text) => Uint8Array.from(text, (c) => c.charCodeAt(0) & 0x7f);
    const chunk = (id, body) => {
        const out = new Uint8Array(8 + body.length + (body.length & 1));
        out.set(ascii(id), 0);
        new DataView(out.buffer).setUint32(4, body.length, true);
        out.set(body, 8);
        return out;
    };
    const join = (parts) => {
        const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
        let at = 0;
        for (const p of parts) {
            out.set(p, at);
            at += p.length;
        }
        return out;
    };
    const fmt = new Uint8Array(16);
    const f = new DataView(fmt.buffer);
    f.setUint16(0, 1, true); // PCM
    f.setUint16(2, 1, true); // mono
    f.setUint32(4, SAMPLE_RATE, true);
    f.setUint32(8, SAMPLE_RATE * 2, true);
    f.setUint16(12, 2, true);
    f.setUint16(14, 16, true);
    const text = (value) => ascii(`${value}\0`);
    const info = join([
        ascii("INFO"),
        chunk("IART", text(call.system)),
        chunk("IGNR", text(call.department)),
        chunk("INAM", text(call.channel)),
        chunk("ISBJ", text(call.list)),
        chunk("ICRD", text(stamp(startedAt))),
        chunk("IPRD", text("BCDx36HP")),
    ]);
    const body = join([ascii("WAVE"), chunk("fmt ", fmt), chunk("LIST", info), chunk("unid", new Uint8Array(2048)), chunk("data", pcm)]);
    return join([ascii("RIFF"), (() => {
            const size = new Uint8Array(4);
            new DataView(size.buffer).setUint32(0, body.length, true);
            return size;
        })(), body]);
}
/** A tab-layer AUF reply: the fields after AUF, a tab, and the byte sum of everything before it modulo 65536. */
export function aufReply(...fields) {
    const text = ["AUF", ...fields].join("\t") + "\t";
    let sum = 0;
    for (let i = 0; i < text.length; i++)
        sum += text.charCodeAt(i);
    return text + String(sum % 65536);
}
const HEX = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0").toUpperCase());
/**
 * The radio's side of the feed. STS turns it on (only while scanning) or off; INFO names the oldest
 * recording and INFO ACK opens its transfer (no reply), INFO CAN drops it (no reply); DATA sends block 1
 * and each DATA ACK the next, then EOT, and the DATA ACK after EOT deletes the file (no reply); NAK sends
 * the block again; CAN ends the transfer and keeps the file. An INFO while one is offered or sending answers
 * NG until the feed is turned off and on, which keeps every file (a peek relies on that).
 */
export class AudioFeed {
    on = false;
    waiting = [];
    offered = null;
    sending = null;
    /** A call that just ended, kept while the feed is on. */
    record(call, startedAt, endedAt, pcm) {
        if (!this.on)
            return;
        this.waiting.push({ name: recordingName(startedAt), date: recordingDate(endedAt), bytes: recordingFile(call, startedAt, pcm) });
        while (this.waiting.length > MAX_RECORDINGS) {
            const dropped = this.waiting.shift();
            if (dropped === this.offered)
                this.offered = this.sending = null;
        }
    }
    /** One AUF line's fields (after AUF, before the checksum) to its reply, or null for none. `scanning`: STS ON is refused otherwise. */
    reply(fields, scanning) {
        const [sub = "", arg = ""] = fields;
        if (sub === "STS") {
            if (!arg)
                return aufReply("STS", this.on ? "ON" : "OFF");
            if ((arg !== "ON" && arg !== "OFF") || (arg === "ON" && !scanning))
                return aufReply("STS", "NG");
            this.on = arg === "ON";
            this.offered = this.sending = null;
            return aufReply("STS", "OK");
        }
        if (sub === "INFO") {
            if (arg === "ACK") {
                if (this.on && this.offered && !this.sending)
                    this.sending = { file: this.offered, block: 0, ended: false };
                return null;
            }
            if (arg === "CAN") {
                if (this.offered && !this.sending)
                    this.drop(this.offered);
                return null;
            }
            if (!this.on || this.offered)
                return aufReply("INFO", "NG");
            const next = this.waiting[0];
            if (!next)
                return aufReply("INFO", "", "", "");
            this.offered = next;
            return aufReply("INFO", next.name, String(next.bytes.length), next.date);
        }
        if (sub === "DATA") {
            const s = this.sending;
            if (!this.on || !s)
                return aufReply("DATA", "NG");
            if (arg === "CAN") {
                this.offered = this.sending = null;
                return aufReply("DATA", "CAN");
            }
            if (arg === "ACK") {
                if (s.ended) {
                    this.drop(s.file);
                    return null;
                }
                s.block++;
            }
            const from = s.block * AUF_BLOCK;
            if (from >= s.file.bytes.length) {
                s.ended = true;
                return aufReply("DATA", "EOT");
            }
            let hex = "";
            for (const b of s.file.bytes.subarray(from, from + AUF_BLOCK))
                hex += HEX[b] ?? "00";
            return aufReply("DATA", String((s.block % 255) + 1), hex);
        }
        return aufReply("ERR");
    }
    drop(file) {
        const at = this.waiting.indexOf(file);
        if (at >= 0)
            this.waiting.splice(at, 1);
        this.offered = this.sending = null;
    }
}
//# sourceMappingURL=audio.js.map