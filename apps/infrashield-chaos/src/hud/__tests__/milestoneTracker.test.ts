// @vitest-environment node
import { describe, expect, it } from "vitest";
import { MILESTONE_ORDER, STALL_TIMEOUT_MS, createMilestoneTracker } from "../milestoneTracker";

describe("milestone tracker", () => {
  it("starts at the first milestone with zero progress", () => {
    expect(createMilestoneTracker(0).state).toEqual({
      kind: "progress",
      reached: 0,
      next: "script-loaded",
    });
  });

  it("advances in order and ends done", () => {
    const tracker = createMilestoneTracker(0);
    MILESTONE_ORDER.forEach((m, i) => {
      const s = tracker.reach(m, i);
      expect(s.kind).toBe(i === MILESTONE_ORDER.length - 1 ? "done" : "progress");
    });
  });

  it("ignores out-of-order and repeated milestones", () => {
    const tracker = createMilestoneTracker(0);
    expect(tracker.reach("engine-ready", 1)).toEqual({
      kind: "progress",
      reached: 0,
      next: "script-loaded",
    });
    tracker.reach("script-loaded", 2);
    expect(tracker.reach("script-loaded", 3)).toMatchObject({ reached: 1, next: "engine-ready" });
  });

  it("reports a stall exactly at the timeout and clears it on progress", () => {
    const tracker = createMilestoneTracker(1000);
    expect(tracker.checkStall(1000 + STALL_TIMEOUT_MS - 1).kind).toBe("progress");
    expect(tracker.checkStall(1000 + STALL_TIMEOUT_MS)).toEqual({
      kind: "stalled",
      reached: 0,
      stalledOn: "script-loaded",
    });
    expect(tracker.reach("script-loaded", 20_000).kind).toBe("progress");
  });

  it("reports engine failure and stays failed", () => {
    const tracker = createMilestoneTracker(0);
    tracker.fail("boom");
    expect(tracker.reach("script-loaded", 1)).toEqual({ kind: "failed", message: "boom" });
    expect(tracker.checkStall(999_999)).toEqual({ kind: "failed", message: "boom" });
  });
});
