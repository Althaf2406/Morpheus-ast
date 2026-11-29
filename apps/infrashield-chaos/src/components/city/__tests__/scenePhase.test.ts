import { describe, expect, it } from "vitest";
import { IDLE_TRACK, nextTrack } from "../scenePhase";
import { revealOrder, type ActiveFault } from "../revealOrder";

// --- Fixtures ---

function fault(target: string, path: readonly string[], affected: readonly string[]): ActiveFault {
  return {
    targetFunctionId: target,
    faultType: "LATENCY",
    affectedNodes: affected,
    cascadePath: path.map((functionId, i) => ({ functionId, reason: "NO_TRY_CATCH" as const, depth: i })),
    taintPaths: [],
    centralityScore: 0,
    blastRadiusScore: 0,
    durationMs: 0,
  };
}

describe("revealOrder", () => {
  it("lists the cascade path first, then remaining affected ids", () => {
    expect(revealOrder(fault("t", ["x", "y"], ["z", "y", "w"]))).toEqual(["x", "y", "z", "w"]);
  });

  it("drops the target and duplicates", () => {
    expect(revealOrder(fault("t", ["t", "x", "x"], ["t", "x", "q"]))).toEqual(["x", "q"]);
  });

  it("is empty when nothing is affected", () => {
    expect(revealOrder(fault("t", [], []))).toEqual([]);
  });
});

describe("nextTrack", () => {
  const f1 = fault("t", ["x"], ["y"]);

  it("stays idle with no fault and no patch", () => {
    expect(nextTrack(IDLE_TRACK, null, false)).toBe(IDLE_TRACK);
  });

  it("starts a fault phase for a new fault", () => {
    const track = nextTrack(IDLE_TRACK, f1, false);
    expect(track).toMatchObject({ phase: "fault", targetId: "t", order: ["x", "y"], key: 1, fault: f1 });
  });

  it("changes nothing for the same fault again", () => {
    const track = nextTrack(IDLE_TRACK, f1, false);
    expect(nextTrack(track, f1, false)).toBe(track);
  });

  it("starts a new clock for a different fault", () => {
    const track = nextTrack(IDLE_TRACK, f1, false);
    const next = nextTrack(track, fault("u", [], []), false);
    expect(next).toMatchObject({ phase: "fault", targetId: "u", key: track.key + 1 });
  });

  it("starts patch on the remembered ids once the fault is gone and patched", () => {
    const faulted = nextTrack(IDLE_TRACK, f1, false);
    const patched = nextTrack(faulted, null, true);
    expect(patched).toMatchObject({ phase: "patch", targetId: "t", order: ["x", "y"], key: faulted.key + 1, fault: null });
  });

  it("keeps the patch track on repeated patched renders", () => {
    const patched = nextTrack(nextTrack(IDLE_TRACK, f1, false), null, true);
    expect(nextTrack(patched, null, true)).toBe(patched);
  });

  it("ignores a patch flag when there was never a target", () => {
    expect(nextTrack(IDLE_TRACK, null, true)).toBe(IDLE_TRACK);
  });

  it("rolls back when a fault returns on the patched target", () => {
    const patched = nextTrack(nextTrack(IDLE_TRACK, f1, false), null, true);
    const back = nextTrack(patched, fault("t", [], ["y"]), false);
    expect(back.phase).toBe("rollback");
    expect(back.key).toBe(patched.key + 1);
  });

  it("starts a plain fault when the returning fault targets another building", () => {
    const patched = nextTrack(nextTrack(IDLE_TRACK, f1, false), null, true);
    expect(nextTrack(patched, fault("other", [], []), false).phase).toBe("fault");
  });

  it("returns to idle on reset and advances the key", () => {
    const faulted = nextTrack(IDLE_TRACK, f1, false);
    const reset = nextTrack(faulted, null, false);
    expect(reset).toMatchObject({ phase: "idle", targetId: null, order: [], fault: null, key: faulted.key + 1 });
  });
});
