/**
 * The display, as STS and GST report it: a form bitfield (one character per line, 1 = large),
 * then a text and style pair per line, then a tail of status fields. Commas inside display text
 * arrive as tabs. The radio's glyph bytes are kept in `text`; the glyph map in the data package
 * says how to draw them.
 */
import { ProtocolError } from "./errors.js";
/**
 * The nine STS tail fields. The SDS specification prints them as reserved; Uniden's own
 * BCDx36HP remote client names them, in this order, and the SDS keeps the same tail.
 * Treat the names as reported until a measurement confirms each one.
 */
export const STS_TAIL_NAMES = ["squelch", "mute", "reserved", "weather_alert", "led_1", "led_2", "signal_level", "backlight_color", "backlight_dimmer"];
/** The GST tail fields, documented in the SDS specification. */
export const GST_TAIL_NAMES = [
    "mute",
    "alert_led",
    "charge_led",
    "waterfall_mode",
    "marker_frequency",
    "modulation",
    "marker_position",
    "center_frequency",
    "lower_frequency",
    "upper_frequency",
    "color_mode",
    "fft_size",
];
export function parseDisplay(frame, options = {}) {
    const f = frame.fields;
    const form = f[0] ?? "";
    if (form.length < 5 || form.length > 20 || /[^01]/.test(form)) {
        throw new ProtocolError(`invalid display form ${JSON.stringify(form)}: expected 5 to 20 characters of 0 and 1`, frame.fields.join(","));
    }
    const count = form.length;
    if (f.length < 1 + 2 * count) {
        throw new ProtocolError(`truncated display: ${count} lines need ${1 + 2 * count} fields, got ${f.length}`, frame.fields.join(","));
    }
    const lines = [];
    for (let i = 0; i < count; i++) {
        lines.push({ text: (f[1 + 2 * i] ?? "").replaceAll("\t", ","), style: f[2 + 2 * i] ?? "", large: form[i] === "1" });
    }
    const tail = f.slice(1 + 2 * count);
    const names = options.tailNames ?? (frame.command === "GST" || frame.command === "GS2" ? GST_TAIL_NAMES : frame.command === "STS" || frame.command === "PST" ? STS_TAIL_NAMES : []);
    const extra = {};
    tail.forEach((value, i) => {
        extra[names[i] ?? `reserved_${i}`] = value;
    });
    return { form, lines, extra, tail, command: frame.command, frame };
}
//# sourceMappingURL=display.js.map