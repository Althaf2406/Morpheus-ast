import { useRef } from "react";
import type { AnimationPhase } from "./phaseReducer.ts";
import { revealOrder } from "./revealOrder.ts";
import type { ActiveFault } from "./revealOrder.ts";
// --- Types ---
/** The Animation_Phase the scene is in, plus the ids it animates. `key` changes whenever the clock must restart. */
export interface PhaseTrack {
  readonly phase: AnimationPhase;
  readonly targetId: string | null;
  readonly order: readonly string[];
  readonly key: number;
  readonly fault: ActiveFault | null;
}
export const IDLE_TRACK: PhaseTrack = { phase: "idle", targetId: null, order: [], key: 0, fault: null };
// --- Transition ---
/**
 * Pure. Derives the next track from the layout's fault and the patch flag.
 * - a new fault starts "fault"; the same fault again changes nothing
 * - a patch (fault gone, patch applied) starts "patch" on the remembered ids
 * - a fault returning on the patched target starts "rollback"
 * - no fault and no patch is "idle" (reset, repository switch)
 */
export function nextTrack(prev: PhaseTrack, fault: ActiveFault | null, patched: boolean): PhaseTrack {
  if (fault !== null) {
    if (prev.fault === fault) return prev;
    const rollback = prev.phase === "patch" && prev.targetId === fault.targetFunctionId;
    return {
      phase: rollback ? "rollback" : "fault",
      targetId: fault.targetFunctionId,
      order: revealOrder(fault),
      key: prev.key + 1,
      fault,
    };
  }
  if (patched) {
    if (prev.phase === "patch" || prev.targetId === null) return prev;
    return { ...prev, phase: "patch", key: prev.key + 1, fault: null };
  }
  return prev.phase === "idle" ? prev : { ...IDLE_TRACK, key: prev.key + 1 };
}
/** Tracks the phase across renders. Idempotent for equal inputs, so a repeated render is safe. */
export function useScenePhase(fault: ActiveFault | null, patched: boolean): PhaseTrack {
  const ref = useRef<PhaseTrack>(IDLE_TRACK);
  ref.current = nextTrack(ref.current, fault, patched);
  return ref.current;
}
