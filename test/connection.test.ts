import { afterEach, describe, expect, it } from "vitest";
import {
  ArgumentError,
  CommandRefused,
  CommandTimeout,
  Connection,
  FrameError,
  PortError,
  ScriptedPort,
  decodeLatin1,
  type CommandClassifier,
  type ConnectionOptions,
  type Frame,
  type ScriptedPortOptions,
} from "../src/core/index.js";

const classifier: CommandClassifier = (command) => {
  const table: Record<string, { effect: "read-only" | "setting" | "hazardous"; denied?: boolean }> = {
    MDL: { effect: "read-only" },
    GSI: { effect: "read-only" },
    GLT: { effect: "read-only" },
    VOL: { effect: "setting" },
    PRG: { effect: "hazardous", denied: true },
  };
  return table[command];
};

const open: Connection[] = [];
afterEach(async () => {
  for (const c of open.splice(0)) await c.close();
});

type Handler = ScriptedPortOptions["handler"];

async function connect(handler: Handler, options: ConnectionOptions = {}) {
  const port = new ScriptedPort({ handler });
  const conn = new Connection(port, { timeout: 200, ...options });
  await conn.open();
  open.push(conn);
  return { port, conn };
}

const tick = () => new Promise((r) => setTimeout(r, 5));

describe("Connection", () => {
  it("sends a command and returns the reply matched by name", async () => {
    const { port, conn } = await connect((line) => (line === "MDL" ? "MDL,SDS100\r" : "ERR\r"));
    const reply = await conn.request("MDL");
    expect(reply?.fields).toEqual(["SDS100"]);
    expect(port.written).toEqual(["MDL"]);
    expect(conn.connected).toBe(true);
  });

  it("turns ERR and NG into CommandRefused and keeps the link", async () => {
    const { conn } = await connect((line) => (line.startsWith("URC") ? "URC,ERR,0002\r" : line.startsWith("FQK") ? "FQK,NG\r" : "ERR\r"));
    await expect(conn.request("URC", [1])).rejects.toMatchObject({ name: "CommandRefused", reply: "ERR", code: "0002" });
    await expect(conn.request("FQK")).rejects.toMatchObject({ name: "CommandRefused", reply: "NG" });
    await expect(conn.request("ZZZ")).rejects.toBeInstanceOf(CommandRefused);
    expect(conn.connected).toBe(true);
  });

  it("a timeout closes the connection and reports the outcome as unknown", async () => {
    const closed: (Error | null)[] = [];
    const { conn } = await connect(() => undefined);
    conn.onClose((r) => {
      closed.push(r);
    });
    const err = await conn.request("MDL", [], { timeout: 50 }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(CommandTimeout);
    expect((err as CommandTimeout).outcome).toBe("unknown");
    expect((err as CommandTimeout).connectionClosed).toBe(true);
    await tick();
    expect(conn.connected).toBe(false);
    expect(closed).toHaveLength(1);
    expect(closed[0]).toBe(err);
    await expect(conn.request("MDL")).rejects.toBe(err);
  });

  it("abandon keeps the link and discards the late reply when it arrives", async () => {
    const seen: Frame[] = [];
    let late: (() => void) | null = null;
    const { port, conn } = await connect((line) => {
      if (line.startsWith("MSV")) {
        return new Promise<string>((resolve) => {
          late = () => {
            resolve("MSV,OK\r");
          };
        });
      }
      return line === "MDL" ? "MDL,SDS100\r" : "ERR\r";
    });
    conn.addFrameListener((f) => seen.push(f));
    const err = await conn.request("MSV", ["", "3"], { timeout: 30, onTimeout: "abandon" }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(CommandTimeout);
    expect((err as CommandTimeout).connectionClosed).toBe(false);
    expect(conn.connected).toBe(true);
    // The late reply must not answer the next request.
    const next = conn.request("MDL");
    (late as unknown as () => void)();
    await tick();
    expect((await next)?.fields).toEqual(["SDS100"]);
    expect(conn.abandonedReplies).toBe(1);
    expect(seen.map((f) => f.command)).toEqual(["MSV"]);
    expect(port.written).toEqual(["MSV,,3", "MDL"]);
  });

  it("an abandoned request that is never answered does not eat the next reply", async () => {
    let silent = true;
    const { conn } = await connect((line) => (line === "MSI" && silent ? undefined : "MSI,<XML>,\r<MSI MenuType=\"TypeSelect\"><Footer No=\"1\" EOT=\"1\"/></MSI>\r"));
    await expect(conn.request("MSI", [], { timeout: 30, onTimeout: "abandon" })).rejects.toBeInstanceOf(CommandTimeout);
    silent = false;
    const reply = await conn.request("MSI");
    expect(reply?.xml?.tag).toBe("MSI");
    expect(conn.abandonedReplies).toBe(0);
  });

  it("joins the pages of a GLT reply into one document", async () => {
    const { conn } = await connect((line) =>
      line.startsWith("GLT")
        ? 'GLT,<XML>,\r<GLT><FL Name="A" Index="1"/><Footer No="1" EOT="0"/></GLT>\rGLT,<XML>,\r<GLT><FL Name="B" Index="2"/><Footer No="2" EOT="1"/></GLT>\r'
        : "ERR\r",
    );
    const reply = await conn.request("GLT", ["FL"]);
    expect(reply?.xml?.children.map((c) => c.tag)).toEqual(["FL", "FL", "Footer"]);
    expect(reply?.xml?.children[2]?.attributes.EOT).toBe("1");
  });

  it("delivers unsolicited frames to listeners and not to the pending request", async () => {
    const seen: string[] = [];
    const { port, conn } = await connect((line) => (line === "MDL" ? "MDL,SDS100\r" : undefined));
    const off = conn.addFrameListener((f) => seen.push(f.command));
    await port.emit("PSI,<XML>,\r<ScannerInfo Mode=\"Scan Mode\"/>\r");
    await tick();
    const reply = await conn.request("MDL");
    expect(reply?.command).toBe("MDL");
    expect(seen).toEqual(["PSI"]);
    off();
    await port.emit("PSI,<XML>,\r<ScannerInfo Mode=\"Scan Mode\"/>\r");
    await tick();
    expect(seen).toEqual(["PSI"]);
  });

  it("serializes requests and transactions so nothing interleaves", async () => {
    const order: string[] = [];
    const { conn } = await connect(async (line) => {
      order.push("rx " + line);
      await new Promise((r) => setTimeout(r, 10));
      return line + ",OK\r";
    });
    const a = conn.transaction(async () => {
      await conn.send("MNU", ["TOP"]);
      await conn.send("MSB", ["", "RETURN_PREVOUS_MODE"]);
      return "t";
    });
    const b = conn.request("MDL");
    expect(await Promise.all([a, b])).toEqual(["t", expect.objectContaining({ command: "MDL" })]);
    expect(order).toEqual(["rx MNU,TOP", "rx MSB,,RETURN_PREVOUS_MODE", "rx MDL"]);
  });

  it("read-only mode refuses anything the classifier does not call read-only", async () => {
    const { port, conn } = await connect((line) => (line.split(",")[0] ?? "") + ",OK\r", { readOnly: true, classifier });
    await expect(conn.request("VOL", [5])).rejects.toBeInstanceOf(ArgumentError);
    await expect(conn.request("XYZ")).rejects.toBeInstanceOf(ArgumentError);
    await expect(conn.requestLine("VOL,5")).rejects.toBeInstanceOf(ArgumentError);
    expect((await conn.request("MDL"))?.command).toBe("MDL");
    expect(port.written).toEqual(["MDL"]);
  });

  it("denied commands are refused unless the caller opts in", async () => {
    const { port, conn } = await connect((line) => (line.split(",")[0] ?? "") + ",OK\r", { classifier });
    await expect(conn.request("PRG")).rejects.toThrow(/deny list/);
    expect((await conn.request("PRG", [], { allowDenied: true }))?.fields).toEqual(["OK"]);
    expect(port.written).toEqual(["PRG"]);
  });

  it("a fragment is counted apart and fails no request: the reply after it is still taken", async () => {
    const { conn } = await connect((line) => (line === "MDL" ? "??junk\rMDL,SDS100\r" : "VER,1\r"));
    expect((await conn.request("MDL"))?.fields).toEqual(["SDS100"]);
    expect(conn.frameErrors).toBe(0);
    expect(conn.fragments).toBe(1);
    expect(conn.lastFragment).toBeInstanceOf(FrameError);
    expect(conn.lastFragment?.message).toMatch(/invalid reply identifier/);
    expect(conn.connected).toBe(true);
    expect((await conn.request("VER"))?.fields).toEqual(["1"]);
  });

  it("commands with no reply resolve to null once written", async () => {
    const { port, conn } = await connect(() => undefined);
    expect(await conn.request("KAL", [], { response: false })).toBeNull();
    expect(port.written).toEqual(["KAL"]);
    expect(conn.connected).toBe(true);
  });

  it("the device going away closes the connection with a PortError", async () => {
    const closed: (Error | null)[] = [];
    const { port, conn } = await connect(() => undefined);
    conn.onClose((r) => {
      closed.push(r);
    });
    await port.close();
    await tick();
    expect(conn.connected).toBe(false);
    expect(closed[0]).toBeInstanceOf(PortError);
    expect((closed[0] as PortError).kind).toBe("unplugged");
  });

  it("keeps the radio's bytes: a reply with glyph bytes survives untouched", async () => {
    const { conn } = await connect(() => "STS,01,¨© \u008b,,0\r");
    const reply = await conn.request("STS");
    expect(reply?.fields[1]).toBe("¨© \u008b");
    expect(decodeLatin1(reply?.raw ?? new Uint8Array())).toContain("¨©");
  });
});
