import { describe, expect, it } from "vitest";
import { AnalysisSessions, AnalysisState, FrameDecoder, MemorySessionStore, encodeLatin1, type Frame } from "../src/core/index.js";

const frameOf = (text: string): Frame => {
  const f = new FrameDecoder().feed(encodeLatin1(text)).frames[0];
  if (!f) throw new Error("no frame");
  return f;
};

describe("AnalysisState", () => {
  it("folds a CURRENT_ACTIVITY document into rows and names the mode from the element", () => {
    let t = 1000;
    const state = new AnalysisState({ now: () => t });
    state.begin("CURRENT_ACTIVITY");
    const folded = state.apply(frameOf('AST,<XML>,\r<AST><CurrentActivity LCN="1" Freq="851.0125MHz" Type="Control"/><CurrentActivity LCN="2" Freq="851.2625MHz" Type="Voice" TGID="101"/></AST>\r'));
    expect(folded).toBe(true);
    expect(state.mode).toBe("CURRENT_ACTIVITY");
    expect(state.records).toHaveLength(2);
    expect(state.records[1]?.TGID).toBe("101");
    expect(state.frames).toBe(1);
    expect(state.live()).toBe(true);
    t += 60;
    expect(state.live()).toBe(false);
    const view = state.toJSON({ CURRENT_ACTIVITY: 200 });
    expect(view).toMatchObject({ mode: "CURRENT_ACTIVITY", running: true, external: false, cadence_ms: 200, frames: 1 });
  });

  it("keeps a Condition element apart from the rows and counts refusals as errors", () => {
    const state = new AnalysisState();
    state.begin("LCN_FINDER");
    state.apply(frameOf('AST,<XML>,\r<AST><LcnFinder Freq="851.0125MHz" LCN="3"/><Status Condition="Searching"/></AST>\r'));
    expect(state.condition).toBe("Searching");
    expect(state.records).toHaveLength(1);
    expect(state.apply(frameOf("AST,ERR\r"))).toBe(true);
    expect(state.error).toBe("AST,ERR");
    expect(state.unmatched).toBe(1);
  });

  it("appends ACTIVITY_LOG lines and bounds the log", () => {
    const state = new AnalysisState({ logEntries: 2 });
    state.begin("ACTIVITY_LOG");
    for (let i = 0; i < 3; i++) state.apply(frameOf(`AST,ACTIVITY_LOG,12:00:0${i},ABCD,Group Voice,Talkgroup ${i},Unit\r`));
    expect(state.mode).toBe("ACTIVITY_LOG");
    expect(state.log).toHaveLength(2);
    expect(state.log[1]).toEqual({ time: "12:00:02", data: "ABCD", message: "Group Voice", descriptions: ["Talkgroup 2", "Unit"] });
    expect(state.apply(frameOf("AST,OK\r"))).toBe(false);
    expect(state.unmatched).toBe(1);
  });

  it("an analysis seen without being requested reads as external and running", () => {
    let t = 1000;
    const state = new AnalysisState({ now: () => t });
    state.apply(frameOf('AST,<XML>,\r<AST><LcnMonitor LCN="1"/></AST>\r'));
    expect(state.toJSON()).toMatchObject({ requested: null, external: true, running: true, mode: "LCN_MONITOR" });
    state.end();
    t += 1;
    expect(state.live()).toBe(false);
  });
});

describe("AnalysisSessions", () => {
  it("records frames and snapshots through the store and lists closed sessions", async () => {
    let t = 1000;
    const store = new MemorySessionStore();
    const sessions = new AnalysisSessions(store, { now: () => t, snapshots: 2, frames: 3 });
    const state = new AnalysisState({ now: () => t });
    state.begin("CURRENT_ACTIVITY");
    const s = sessions.begin("CURRENT_ACTIVITY", [12]);
    expect(sessions.status()).toMatchObject({ recording: true, id: s.id, mode: "CURRENT_ACTIVITY" });
    for (let i = 0; i < 5; i++) {
      t += 1;
      const f = frameOf(`AST,<XML>,\r<AST><CurrentActivity LCN="${i}"/></AST>\r`);
      state.apply(f);
      sessions.capture(f, state);
      sessions.observe(state);
    }
    await sessions.update(state, { force: true });
    expect(s.stream).toHaveLength(3);
    expect(s.snapshots).toHaveLength(2);
    expect(await sessions.summaries()).toEqual([]); // the open one is never listed
    await sessions.end();
    const list = await sessions.summaries();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ id: s.id, frames: 5, closed: true, stream_frames: 3, snapshots: 2, parameters: ["12"] });
    expect((await sessions.read(s.id))?.stream).toHaveLength(3);
    expect(await sessions.delete(s.id)).toBe(true);
    expect(await sessions.read(s.id)).toBeNull();
  });
});
