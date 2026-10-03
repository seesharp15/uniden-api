/**
 * One reading of the radio's state: a GSI (or PSI) ScannerInfo document with the parts every
 * consumer needs lifted out. The RSSI sentinel (-999 means no reading) is replaced in the XML
 * attribute itself, because consumers read `Property.Rssi` straight from the document as well.
 */
import { ProtocolError } from "./errors.js";
import type { Frame } from "./framing.js";
import { xmlChild, xmlFindAll, type XmlNode } from "./xml.js";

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
export function applySentinels(root: XmlNode, rules: readonly SentinelRule[]): void {
  for (const rule of rules) {
    for (const node of [root, ...xmlFindAll(root, rule.element)]) {
      if (node.tag !== rule.element) continue;
      const present = Object.hasOwn(node.attributes, rule.attribute);
      const raw = (node.attributes[rule.attribute] ?? "").trim();
      if (!present || raw === "") {
        if (rule.absent) node.attributes[rule.attribute] = rule.text;
        continue;
      }
      if ((rule.compare ?? "number") === "number") {
        const value = Number(raw);
        if (!Number.isFinite(value)) {
          if (rule.absent) node.attributes[rule.attribute] = rule.text;
        } else if (value === Number(rule.sentinel)) node.attributes[rule.attribute] = rule.text;
      } else if (raw === String(rule.sentinel)) node.attributes[rule.attribute] = rule.text;
    }
  }
}

export function readSnapshot(frame: Frame, sentinels: readonly SentinelRule[] = [], now: number = Date.now()): Snapshot {
  const root = frame.xml;
  if (root?.tag !== "ScannerInfo") throw new ProtocolError(`expected a ScannerInfo document, got ${root?.tag ?? "no XML"}`);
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
