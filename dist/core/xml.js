/**
 * A small XML reader for the radio's replies (GSI, PSI, MSI, GLT, AST, DIR), so the same code
 * runs in the browser, Node and a worker without DOMParser. It keeps ElementTree's text/tail
 * split, which the field dictionaries rely on, and refuses DOCTYPEs and external entities.
 */
import { ProtocolError } from "./errors.js";
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
export function unescapeXml(value) {
    return value.replace(/&(#x?[0-9a-fA-F]+|\w+);/g, (whole, name) => {
        if (name.startsWith("#")) {
            const hex = name[1] === "x" || name[1] === "X";
            const code = parseInt(hex ? name.slice(2) : name.slice(1), hex ? 16 : 10);
            return Number.isFinite(code) ? String.fromCodePoint(code) : whole;
        }
        return Object.hasOwn(ENTITIES, name) ? ENTITIES[name] : whole;
    });
}
/** Index just past the `>` that closes the tag starting at `open`, honouring quotes; -1 if unterminated. */
function tagEnd(source, open) {
    let cursor = open + 1;
    let quote = null;
    while (cursor < source.length) {
        const ch = source[cursor];
        if (quote) {
            if (ch === quote)
                quote = null;
        }
        else if (ch === '"' || ch === "'")
            quote = ch;
        else if (ch === ">")
            return cursor;
        cursor++;
    }
    return -1;
}
/**
 * Whether `source` holds one complete document: returns the index just past the root's closing
 * tag, or -1 when more bytes are needed. Comments, processing instructions and leading
 * whitespace are skipped; a DOCTYPE is refused.
 */
export function xmlDocumentEnd(source) {
    let at = 0;
    let depth = 0;
    let started = false;
    while (at < source.length) {
        const open = source.indexOf("<", at);
        if (open < 0)
            return -1;
        if (source.startsWith("<!DOCTYPE", open) || source.startsWith("<!ENTITY", open)) {
            throw new ProtocolError("DTD and entity declarations are not allowed", source.slice(0, 64));
        }
        if (source.startsWith("<?", open) || source.startsWith("<!--", open) || source.startsWith("<!", open)) {
            const terminator = source.startsWith("<?", open) ? "?>" : source.startsWith("<!--", open) ? "-->" : ">";
            const close = source.indexOf(terminator, open);
            if (close < 0)
                return -1;
            at = close + terminator.length;
            continue;
        }
        const end = tagEnd(source, open);
        if (end < 0)
            return -1;
        const body = source.slice(open + 1, end);
        if (body.startsWith("/"))
            depth--;
        else {
            started = true;
            if (!body.endsWith("/"))
                depth++;
        }
        at = end + 1;
        if (started && depth <= 0)
            return at;
    }
    return -1;
}
/** Parses one document. Throws ProtocolError on malformed input. */
export function parseXml(source) {
    let at = 0;
    const stack = [];
    let root = null;
    const appendText = (value) => {
        if (!value)
            return;
        const owner = stack[stack.length - 1];
        if (!owner)
            return;
        const last = owner.children[owner.children.length - 1];
        if (last)
            last.tail = (last.tail ?? "") + value;
        else
            owner.text = (owner.text ?? "") + value;
    };
    while (at < source.length) {
        if (source.startsWith("<?", at) || source.startsWith("<!--", at) || source.startsWith("<!", at)) {
            if (source.startsWith("<!DOCTYPE", at) || source.startsWith("<!ENTITY", at)) {
                throw new ProtocolError("DTD and entity declarations are not allowed", source.slice(at, at + 64));
            }
            const terminator = source.startsWith("<?", at) ? "?>" : source.startsWith("<!--", at) ? "-->" : ">";
            const close = source.indexOf(terminator, at);
            at = close < 0 ? source.length : close + terminator.length;
            continue;
        }
        if (source[at] !== "<") {
            const next = source.indexOf("<", at);
            const value = source.slice(at, next < 0 ? source.length : next);
            if (stack.length)
                appendText(unescapeXml(value));
            else if (value.trim())
                throw new ProtocolError("Text outside the root element", value.slice(0, 64));
            at = next < 0 ? source.length : next;
            continue;
        }
        if (source.startsWith("</", at)) {
            const end = source.indexOf(">", at);
            if (end < 0)
                throw new ProtocolError("Unterminated XML end tag", source.slice(at, at + 64));
            const closed = stack.pop();
            const name = source.slice(at + 2, end).trim();
            if (closed?.tag !== name)
                throw new ProtocolError(`Mismatched XML end tag </${name}>`, source.slice(at, at + 64));
            at = end + 1;
            if (!stack.length)
                break;
            continue;
        }
        const end = tagEnd(source, at);
        if (end < 0)
            throw new ProtocolError("Unterminated XML tag", source.slice(at, at + 64));
        const body = source.slice(at + 1, end);
        const empty = body.endsWith("/");
        const inner = (empty ? body.slice(0, -1) : body).trim();
        const name = /^[^\s]+/.exec(inner)?.[0];
        if (!name)
            throw new ProtocolError("Nameless XML tag", body.slice(0, 64));
        const attributes = {};
        for (const m of inner.slice(name.length).matchAll(/([^\s=]+)\s*=\s*("([^"]*)"|'([^']*)')/g)) {
            attributes[m[1]] = unescapeXml(m[3] ?? m[4] ?? "");
        }
        const element = { tag: name, attributes, children: [], text: null, tail: null };
        const parent = stack[stack.length - 1];
        if (parent)
            parent.children.push(element);
        else if (root)
            throw new ProtocolError("More than one XML root", name);
        else
            root = element;
        if (!empty)
            stack.push(element);
        at = end + 1;
        if (empty && !stack.length)
            break;
    }
    if (stack.length)
        throw new ProtocolError("Unterminated XML document", stack.map((n) => n.tag).join("/"));
    if (!root)
        throw new ProtocolError("Empty XML document");
    return root;
}
/** The first child with this tag, or undefined. */
export function xmlChild(node, tag) {
    return node.children.find((c) => c.tag === tag);
}
/** Every descendant with this tag, in document order. */
export function xmlFindAll(node, tag) {
    const out = [];
    const walk = (n) => {
        for (const c of n.children) {
            if (c.tag === tag)
                out.push(c);
            walk(c);
        }
    };
    walk(node);
    return out;
}
//# sourceMappingURL=xml.js.map