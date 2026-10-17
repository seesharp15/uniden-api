export interface XmlNode {
    tag: string;
    attributes: Record<string, string>;
    children: XmlNode[];
    text: string | null;
    tail: string | null;
}
export declare function unescapeXml(value: string): string;
/**
 * Whether `source` holds one complete document: returns the index just past the root's closing
 * tag, or -1 when more bytes are needed. Comments, processing instructions and leading
 * whitespace are skipped; a DOCTYPE is refused.
 */
export declare function xmlDocumentEnd(source: string): number;
/** Parses one document. Throws ProtocolError on malformed input. */
export declare function parseXml(source: string): XmlNode;
/** The first child with this tag, or undefined. */
export declare function xmlChild(node: XmlNode, tag: string): XmlNode | undefined;
/** Every descendant with this tag, in document order. */
export declare function xmlFindAll(node: XmlNode, tag: string): XmlNode[];
//# sourceMappingURL=xml.d.ts.map