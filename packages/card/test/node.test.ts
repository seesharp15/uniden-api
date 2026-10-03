import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cardDirIn, describeCards, findCards, LocalCard, looksLikeCardDir, planFavoritesWrite, writePlan } from "../src/node.js";
import { fixture } from "./helpers.js";

const HEADER = "TargetModel\tBCDx36HP\r\nFormatVersion\t1.00\r\n";

/** A temp directory shaped like a mounted card: <root>/NO NAME/BCDx36HP/... */
let root: string;
let volume: string;
let cardDir: string;

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "uniden-card-"));
  volume = join(root, "NO NAME");
  cardDir = join(volume, "BCDx36HP");
  mkdirSync(join(cardDir, "favorites_lists"), { recursive: true });
  mkdirSync(join(cardDir, "firmware"), { recursive: true });
  for (const p of ["scanner.inf", "favorites_lists/f_list.cfg", "favorites_lists/f_000001.hpd", "favorites_lists/f_000003.hpd"]) writeFileSync(join(cardDir, p), fixture(p), "latin1");
});
afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("LocalCard", () => {
  it("reads, writes, lists and deletes card files byte for byte", async () => {
    const card = new LocalCard(cardDir);
    const odd = HEADER + "Note\téÿ\r\n";
    await card.writeText("favorites_lists/f_004321.hpd", odd);
    expect(await card.readText("favorites_lists/f_004321.hpd")).toBe(odd);
    expect((await card.list("favorites_lists")).find((e) => e.name === "f_004321.hpd")).toMatchObject({ kind: "file", size: odd.length });
    await card.remove("favorites_lists/f_004321.hpd");
    expect(await card.exists("favorites_lists/f_004321.hpd")).toBe(false);
    expect(await card.readText("favorites_lists/f_004321.hpd")).toBeNull();
    expect(await card.readBytes("missing.bin")).toBeNull();
    expect(await card.list("does_not_exist")).toEqual([]);
    expect((await card.freeSpace()) ?? 0).toBeGreaterThan(0);
  });

  it("refuses paths that leave the card folder", async () => {
    const card = new LocalCard(cardDir);
    await expect(card.readText("../outside.cfg")).rejects.toThrow(/outside the card/);
    await expect(card.writeText("../../outside.cfg", "x")).rejects.toThrow(/outside the card/);
  });

  it("adds a favorites list on disk in the scanner's order", async () => {
    const card = new LocalCard(cardDir);
    writeFileSync(join(cardDir, "app_data.cfg"), HEADER + "ModeInfo\tScan\r\n", "latin1");
    const list = HEADER + "Conventional\t\t\tNew\tOff\t\tConventional\tOff\tOff\t0\tOff\tOff\t400\tAuto\t8\r\n";
    const res = await writePlan(card, await planFavoritesWrite(card, [{ name: "Riverside", text: list }]));
    expect(res.written).toEqual(["favorites_lists/f_000002.hpd", "favorites_lists/f_list.cfg"]);
    expect(res.deleted).toEqual(["app_data.cfg"]);
    expect(res.verified).toBe(true);
  });
});

describe("finding cards on attached volumes", () => {
  it("recognises a card folder and the volume holding one", async () => {
    expect(await looksLikeCardDir(cardDir)).toBe(true);
    expect(await looksLikeCardDir(join(cardDir, "firmware"))).toBe(false);
    expect(await cardDirIn(volume)).toBe(cardDir);
    expect(await cardDirIn(cardDir)).toBe(cardDir);
    expect(await cardDirIn(root)).toBeNull();
  });

  it("finds a card under an extra path and describes it", async () => {
    const found = await findCards({ extraPaths: [volume], containers: [] });
    expect(found.map((f) => f.path)).toEqual([cardDir]);
    expect(found[0]).toMatchObject({ name: "NO NAME", writable: true });
    const [described] = await describeCards(found);
    expect(described?.info.scanner?.model).toBe("SDS100");
    expect(described?.info.lists.map((l) => l.name)).toContain("Lakeside Trunked");
  });

  it("finds a card in a mount container, and nothing where there is none", async () => {
    expect((await findCards({ containers: [root] })).map((f) => f.path)).toEqual([cardDir]);
    expect(await findCards({ extraPaths: [root], containers: [] })).toEqual([]);
  });
});
