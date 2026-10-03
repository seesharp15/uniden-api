import { describe, expect, it } from "vitest";
import { APIError, ArgumentError, CommandRefused, CommandTimeout, PortError, ProtocolError, UnidenApiError } from "../src/core/index.js";

describe("typed errors", () => {
  it("carry their class name so callers can switch on it", () => {
    const errors = [
      new ProtocolError("bad form", "STS,0000"),
      new CommandTimeout("GSI", 3000, true),
      new CommandRefused("URC", "ERR", "0002"),
      new ArgumentError("VOL", "level 99 is outside 0-15", "99"),
      new PortError("in-use", "Another program is using the scanner."),
      new APIError(409, { error: "refused" }),
    ];
    for (const e of errors) {
      expect(e).toBeInstanceOf(UnidenApiError);
      expect(e).toBeInstanceOf(Error);
      expect(e.name).toBe(e.constructor.name);
    }
  });

  it("a timeout always reports the outcome as unknown", () => {
    const closed = new CommandTimeout("MSV", 1000, true);
    const kept = new CommandTimeout("MSV", 1000, false);
    expect(closed.outcome).toBe("unknown");
    expect(kept.outcome).toBe("unknown");
    expect(closed.message).toContain("connection closed");
    expect(kept.message).toContain("late reply will be discarded");
  });

  it("a refusal distinguishes ERR from NG and keeps the code", () => {
    const e = new CommandRefused("URC", "ERR", "0003", "session over limit");
    expect(e.reply).toBe("ERR");
    expect(e.code).toBe("0003");
    expect(e.message).toBe("URC: ERR 0003: session over limit");
    expect(new CommandRefused("FQK", "NG").message).toBe("FQK: NG");
  });
});
