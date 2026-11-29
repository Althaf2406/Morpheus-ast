// Pure milestone state machine. No React, no timers: callers supply timestamps.

export type Milestone = "script-loaded" | "engine-ready" | "sample-analyzed" | "scene-ready";

export const MILESTONE_ORDER: readonly Milestone[] = [
  "script-loaded",
  "engine-ready",
  "sample-analyzed",
  "scene-ready",
];

export const STALL_TIMEOUT_MS = 15_000;

export type TrackerState =
  | { readonly kind: "progress"; readonly reached: number; readonly next: Milestone }
  | { readonly kind: "stalled"; readonly reached: number; readonly stalledOn: Milestone }
  | { readonly kind: "failed"; readonly message: string }
  | { readonly kind: "done" };

export interface MilestoneTracker {
  reach(milestone: Milestone, atMs: number): TrackerState;
  fail(message: string): TrackerState;
  checkStall(nowMs: number): TrackerState;
  readonly state: TrackerState;
}

export function createMilestoneTracker(startMs: number): MilestoneTracker {
  let reached = 0;
  let lastMs = startMs;
  let failure: string | null = null;
  let stalled = false;

  const compute = (): TrackerState => {
    if (failure !== null) return { kind: "failed", message: failure };
    if (reached >= MILESTONE_ORDER.length) return { kind: "done" };
    const pending = MILESTONE_ORDER[reached];
    return stalled
      ? { kind: "stalled", reached, stalledOn: pending }
      : { kind: "progress", reached, next: pending };
  };

  return {
    reach(milestone, atMs) {
      if (failure === null && MILESTONE_ORDER[reached] === milestone) {
        reached += 1;
        lastMs = atMs;
        stalled = false;
      }
      return compute();
    },
    fail(message) {
      failure = message;
      return compute();
    },
    checkStall(nowMs) {
      if (failure === null && reached < MILESTONE_ORDER.length && nowMs - lastMs >= STALL_TIMEOUT_MS) {
        stalled = true;
      }
      return compute();
    },
    get state() {
      return compute();
    },
  };
}
