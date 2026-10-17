import type { Frame } from "./framing.js";
export interface DisplayLine {
    /** The line's text with tabs turned back into commas; glyph bytes untouched. */
    text: string;
    /** The style row: one character per column (`_` underline, `*` cursor/highlight, space none). */
    style: string;
    /** Large font (24 columns on the SDS100) rather than small (30 columns). */
    large: boolean;
}
export interface Display {
    /** The form bitfield as received. */
    form: string;
    lines: DisplayLine[];
    /** The tail fields by name; unnamed ones are `reserved_N`. */
    extra: Record<string, string>;
    /** The tail fields in order. */
    tail: string[];
    command: string;
    /** The frame the display was read from. */
    frame: Frame;
}
/**
 * The nine STS tail fields. The SDS specification prints them as reserved; Uniden's own
 * BCDx36HP remote client names them, in this order, and the SDS keeps the same tail.
 * Treat the names as reported until a measurement confirms each one.
 */
export declare const STS_TAIL_NAMES: readonly string[];
/** The GST tail fields, documented in the SDS specification. */
export declare const GST_TAIL_NAMES: readonly string[];
export interface ParseDisplayOptions {
    /** Names for the tail fields; defaults to the STS or GST list by the frame's command. */
    tailNames?: readonly string[];
}
export declare function parseDisplay(frame: Frame, options?: ParseDisplayOptions): Display;
//# sourceMappingURL=display.d.ts.map