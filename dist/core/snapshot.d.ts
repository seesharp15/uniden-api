import type { Frame } from "./framing.js";
import { type XmlNode } from "./xml.js";
/** A rule from the data package: an attribute value that means "no reading". */
export interface SentinelRule {
    element: string;
    attribute: string;
    compare?: "number" | "string";
    sentinel: number | string;
    /** The display text to put in its place. */
    text: string;
    /** Also fill the text in when the attribute is absent or empty. */
    absent?: boolean;
}
export interface Snapshot {
    root: XmlNode;
    mode: string | null;
    screen: string | null;
    properties: Record<string, string>;
    databaseCounter: number | null;
    frame: Frame;
    /** When the reading was taken, milliseconds since the epoch. */
    at: number;
}
/** Applies the sentinel rules in place. Raw bytes in the frame are untouched. */
export declare function applySentinels(root: XmlNode, rules: readonly SentinelRule[]): void;
export declare function readSnapshot(frame: Frame, sentinels?: readonly SentinelRule[], now?: number): Snapshot;
//# sourceMappingURL=snapshot.d.ts.map