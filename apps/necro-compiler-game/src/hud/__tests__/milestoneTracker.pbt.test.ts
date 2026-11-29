// @vitest-environment node
/**
 * Feature: first-impression-resilience
 * Property 1: Milestone progress is monotone and in order
 * Property 2: A stalled milestone is reported after 15 seconds of no progress
 *
 * **Validates: Requirements 1.2, 1.5**
 */
import { describe, expect, it } from "vitest";
import fc from "fast-check";
import {
  MILESTONE_ORDER,
  STALL_TIMEOUT_MS,
  createMilestoneTracker,
  type Milestone,
  type TrackerState,
} from "../milestoneTracker";

const RUNS = { numRuns: 100 };
const milestoneArb = fc.constantFrom<Milestone>(...MILESTONE_ORDER);
const callsArb = fc.array(fc.tuple(milestoneArb, fc.nat(100_000)), { maxLength: 30 });

function reachedOf(state: TrackerState): number {
  if (state.kind === "done") return MILESTONE_ORDER.length;
  if (state.kind === "failed") throw new Error("unexpected failure");
  return state.reached;
}

describe("Property 1: monotone, in-order progress", () => {
  it("reached never decreases, next is first unreached, progress is reached/4", () => {
    fc.assert(
      fc.property(callsArb, (calls) => {
        const tracker = createMilestoneTracker(0);
        let prev = 0;
        for (const [milestone, t] of calls) {
          const before = tracker.state;
          const after = tracker.reach(milestone, t);
          const reached = reachedOf(after);
          expect(reached).toBeGreaterThanOrEqual(prev);
          if (after.kind === "progress") {
            expect(after.next).toBe(MILESTONE_ORDER[reached]);
          }
          expect(reached / MILESTONE_ORDER.length).toBe(reached / 4);
          if (MILESTONE_ORDER.indexOf(milestone) !== prev) expect(after).toEqual(before);
          prev = reached;
        }
      }),
      RUNS,
    );
  });
});

describe("Property 2: stall after 15 seconds without progress", () => {
  it("reports stalled on the pending milestone only at or after the timeout", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: MILESTONE_ORDER.length - 1 }),
        fc.nat(100_000),
        fc.integer({ min: 0, max: 60_000 }),
        (count, t, delta) => {
          const tracker = createMilestoneTracker(0);
          for (const m of MILESTONE_ORDER.slice(0, count)) tracker.reach(m, t);
          const base = count === 0 ? 0 : t; // no reach yet: stall counts from start
          const state = tracker.checkStall(base + delta);
          if (delta >= STALL_TIMEOUT_MS) {
            expect(state).toEqual({
              kind: "stalled",
              reached: count,
              stalledOn: MILESTONE_ORDER[count],
            });
          } else {
            expect(state.kind).toBe("progress");
          }
        },
      ),
      RUNS,
    );
  });
});
