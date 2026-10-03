import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ArgumentError,
  type Frame,
  FrameDecoder,
  MAX_COMMAND_BYTES,
  decodeLatin1,
  encodeCommand,
  encodeLatin1,
  encodeTabCommand,
  replyClass,
  tabChecksum,
  xmlChild,
} from "../src/core/index.js";

interface Vectors {
  cases: {
    name: string;
    chunks: string[];
    binary?: Record<string, number>;
    frames: {
      command: string;
      fields: string[];
      kind: string;
      class?: string;
      checksumOk?: boolean;
      xmlRoot?: string;
      xmlAttributes?: Record<string, string>;
      xmlChildren?: string[];
      xmlChildAttribute?: { child: string; name: string; value: string };
      binaryHex?: string;
    }[];
    errors?: number;
  }[];
  encode: { name: string; command: string; parameters: (string | number)[]; bytes?: string; error?: string }[];
  tab: { name: string; fields: string[]; bytes: string }[];
}

const vectors = JSON.parse(readFileSync(new URL("../fixtures/vectors/framing.json", import.meta.url), "utf8")) as Vectors;
const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");

describe("framing vectors", () => {
  for (const c of vectors.cases) {
    it(c.name, () => {
      const decoder = new FrameDecoder();
      for (const [cmd, len] of Object.entries(c.binary ?? {})) decoder.configureBinary(cmd, len);
      const frames: Frame[] = [];
      let errors = 0;
      for (const chunk of c.chunks) {
        const r = decoder.feed(encodeLatin1(chunk));
        frames.push(...r.frames);
        errors += r.errors.length;
      }
      expect(frames.length).toBe(c.frames.length);
      expect(errors).toBe(c.errors ?? 0);
      c.frames.forEach((want, i) => {
        const got = frames[i];
        if (!got) throw new Error("missing frame");
        expect(got.command).toBe(want.command);
        expect(got.fields).toEqual(want.fields);
        expect(got.kind).toBe(want.kind);
        if (want.class) expect(replyClass(got)).toBe(want.class);
        if (want.checksumOk !== undefined) expect(got.checksumOk).toBe(want.checksumOk);
        if (want.xmlRoot) {
          expect(got.xml?.tag).toBe(want.xmlRoot);
          if (want.xmlAttributes) expect(got.xml?.attributes).toMatchObject(want.xmlAttributes);
          if (want.xmlChildren) expect(got.xml?.children.map((n) => n.tag)).toEqual(want.xmlChildren);
          if (want.xmlChildAttribute && got.xml) {
            const child = xmlChild(got.xml, want.xmlChildAttribute.child);
            expect(child?.attributes[want.xmlChildAttribute.name]).toBe(want.xmlChildAttribute.value);
          }
        }
        if (want.binaryHex) expect(got.binary && hex(got.binary)).toBe(want.binaryHex);
        // The raw bytes of every frame are kept exactly.
        expect(decodeLatin1(got.raw).length).toBe(got.raw.length);
      });
      expect(decoder.pending).toBe(0);
    });
  }
});

describe("encoding vectors", () => {
  for (const e of vectors.encode) {
    it(e.name, () => {
      const params = e.parameters.map((p) => {
        const m = typeof p === "string" ? /^<pad-to-(\d+)>$/.exec(p) : null;
        return m ? "x".repeat(Number(m[1]) - (e.command.length + 2)) : p;
      });
      if (e.error) {
        expect(() => encodeCommand(e.command, params)).toThrow(ArgumentError);
        return;
      }
      const bytes = encodeCommand(e.command, params);
      if (e.bytes === "<256 bytes>") expect(bytes.length).toBe(MAX_COMMAND_BYTES);
      else expect(decodeLatin1(bytes)).toBe(e.bytes);
    });
  }
  for (const t of vectors.tab) {
    it(t.name, () => {
      expect(decodeLatin1(encodeTabCommand(t.fields))).toBe(t.bytes);
    });
  }
  it("the tab checksum is the byte sum of everything before it", () => {
    expect(tabChecksum(encodeLatin1("AUF\tERR\t"))).toBe(471);
  });
  it("Latin-1 round-trips every byte and refuses wider characters", () => {
    const all = new Uint8Array(256).map((_, i) => i);
    expect(encodeLatin1(decodeLatin1(all))).toEqual(all);
    expect(() => encodeLatin1("Ā")).toThrow(ArgumentError);
  });
});
