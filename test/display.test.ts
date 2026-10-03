import { describe, expect, it } from "vitest";
import { FrameDecoder, ProtocolError, encodeLatin1, parseDisplay, type Frame } from "../src/core/index.js";

const frameOf = (text: string): Frame => {
  const f = new FrameDecoder().feed(encodeLatin1(text)).frames[0];
  if (!f) throw new Error("no frame");
  return f;
};

describe("parseDisplay", () => {
  it("reads the form, the line pairs with tabs turned back to commas, and the named tail", () => {
    const sts = frameOf("STS,01100,Line one\tA,____,Big line ¨©,,Big two,**,Small,,Last,,0,1,0,0,,,0,OFF,3\r");
    const d = parseDisplay(sts);
    expect(d.form).toBe("01100");
    expect(d.lines).toHaveLength(5);
    expect(d.lines[0]).toEqual({ text: "Line one,A", style: "____", large: false });
    expect(d.lines[1]).toEqual({ text: "Big line ¨©", style: "", large: true });
    expect(d.lines[2]?.large).toBe(true);
    expect(d.lines[3]?.large).toBe(false);
    expect(d.lines[4]?.text).toBe("Last");
    expect(d.tail).toEqual(["0", "1", "0", "0", "", "", "0", "OFF", "3"]);
    expect(d.extra.backlight_color).toBe("OFF");
    expect(d.extra.backlight_dimmer).toBe("3");
    expect(d.extra.squelch).toBe("0");
  });

  it("names the GST tail", () => {
    const gst = frameOf("GST,00000,,,,,,,,,,,0,OFF,OFF,1,154.4150,NFM,120,154.4150,154.0000,155.0000,COLOR,240\r");
    const d = parseDisplay(gst);
    expect(d.lines).toHaveLength(5);
    expect(d.extra.waterfall_mode).toBe("1");
    expect(d.extra.modulation).toBe("NFM");
    expect(d.extra.fft_size).toBe("240");
  });

  it("refuses a bad form and truncated lines", () => {
    expect(() => parseDisplay(frameOf("STS,01x1,a,,b,\r"))).toThrow(ProtocolError);
    expect(() => parseDisplay(frameOf("STS,0101,a,,b\r"))).toThrow(ProtocolError);
    expect(() => parseDisplay(frameOf("STS,0\r"))).toThrow(ProtocolError);
  });

  it("the SDS100's seventeen-line screen parses with its three large lines", () => {
    const form = "00001010100000000";
    const lines = Array.from({ length: 17 }, (_, i) => `L${i},`).join(",");
    const d = parseDisplay(frameOf(`STS,${form},${lines},1,OFF,3,,,,,,,,,\r`));
    expect(d.lines.filter((l) => l.large).map((l) => l.text)).toEqual(["L4", "L6", "L8"]);
    expect(d.tail).toHaveLength(12);
  });
});
