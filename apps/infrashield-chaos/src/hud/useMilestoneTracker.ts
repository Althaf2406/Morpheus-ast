import { useCallback, useEffect, useRef, useState } from "react";
import {
  createMilestoneTracker,
  type Milestone,
  type MilestoneTracker,
  type TrackerState,
} from "./milestoneTracker.ts";

const STALL_CHECK_INTERVAL_MS = 1_000;

/** The write side of the tracker, handed to code that emits milestones. */
export interface MilestoneSink {
  readonly reach: (milestone: Milestone) => void;
  readonly fail: (message: string) => void;
}

export interface MilestoneHandle extends MilestoneSink {
  readonly state: TrackerState;
}

export function useMilestoneTracker(): MilestoneHandle {
  const ref = useRef<MilestoneTracker | null>(null);
  if (ref.current === null) ref.current = createMilestoneTracker(Date.now());
  const tracker = ref.current;
  const [state, setState] = useState<TrackerState>(tracker.state);

  const reach = useCallback(
    (milestone: Milestone) => setState(tracker.reach(milestone, Date.now())),
    [tracker],
  );
  const fail = useCallback((message: string) => setState(tracker.fail(message)), [tracker]);

  useEffect(() => {
    reach("script-loaded");
    const id = setInterval(() => setState(tracker.checkStall(Date.now())), STALL_CHECK_INTERVAL_MS);
    return () => clearInterval(id);
  }, [tracker, reach]);

  return { state, reach, fail };
}
