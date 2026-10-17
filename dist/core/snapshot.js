/**
 * One reading of the radio's state: a GSI (or PSI) ScannerInfo document with the parts every
 * consumer needs lifted out. The RSSI sentinel (-999 means no reading) is replaced in the XML
 * attribute itself, because consumers read `Property.Rssi` straight from the document as well.
 */
import { ProtocolError } from "./errors.js";
import { xmlChild, xmlFindAll } from "./xml.js";
/** Applies the sentinel rules in place. Raw bytes in the frame are untouched. */
export function applySentinels(root, rules) {
    for (const rule of rules) {
        for (const node of [root, ...xmlFindAll(root, rule.element)]) {
            if (node.tag !== rule.element)
                continue;
            const present = Object.hasOwn(node.attributes, rule.attribute);
            const raw = (node.attributes[rule.attribute] ?? "").trim();
            if (!present || raw === "") {
                if (rule.absent)
                    node.attributes[rule.attribute] = rule.text;
                continue;
            }
            if ((rule.compare ?? "number") === "number") {
                const value = Number(raw);
                if (!Number.isFinite(value)) {
                    if (rule.absent)
                        node.attributes[rule.attribute] = rule.text;
                }
                else if (value === Number(rule.sentinel))
                    node.attributes[rule.attribute] = rule.text;
            }
            else if (raw === String(rule.sentinel))
                node.attributes[rule.attribute] = rule.text;
        }
    }
}
export function readSnapshot(frame, sentinels = [], now = Date.now()) {
    const root = frame.xml;
    if (root?.tag !== "ScannerInfo")
        throw new ProtocolError(`expected a ScannerInfo document, got ${root?.tag ?? "no XML"}`);
    applySentinels(root, sentinels);
    const list = xmlChild(root, "MonitorList");
    const counterText = list?.attributes.DB_Counter;
    const counter = counterText === undefined ? null : Number(counterText);
    return {
        root,
        mode: root.attributes.Mode ?? null,
        screen: root.attributes.V_Screen ?? null,
        properties: xmlChild(root, "Property")?.attributes ?? {},
        databaseCounter: counter !== null && Number.isFinite(counter) ? counter : null,
        frame,
        at: now,
    };
}
//# sourceMappingURL=snapshot.js.map