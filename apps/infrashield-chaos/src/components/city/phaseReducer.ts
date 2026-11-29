export type AnimationPhase = "idle" | "fault" | "patch" | "rollback";

export interface PhaseState {
  readonly targetLit: boolean;
  readonly beaconOn: boolean;
  readonly groundRingProgress: number;
  readonly litAffectedIds: readonly string[];
  readonly strobeProgress: number;
}

// --- Constants ---

export const PHASE_DURATION_MS: Readonly<Record<AnimationPhase, number>> = {
  idle: 0,
  fault: 1800,
  patch: 1800,
  rollback: 1800,
};

const IDLE_STATE: PhaseState = {
  targetLit: true,
  beaconOn: false,
  groundRingProgress: 0,
  litAffectedIds: [],
  strobeProgress: 0,
};

// --- Helpers ---

function clampElapsed(elapsedMs: number, durationMs: number): number {
  if (!Number.isFinite(elapsedMs)) return elapsedMs > 0 ? durationMs : 0;
  return Math.min(Math.max(elapsedMs, 0), durationMs);
}

/** Completed step windows: the target step is window 0, affected ids follow in order. */
function completedSteps(elapsedMs: number, durationMs: number, stepCount: number): number {
  return Math.min(Math.floor((elapsedMs * stepCount) / durationMs), stepCount);
}

// --- Phases ---

function faultState(elapsedMs: number, affectedOrder: readonly string[]): PhaseState {
  const duration = PHASE_DURATION_MS.fault;
  const steps = completedSteps(elapsedMs, duration, affectedOrder.length + 1);
  const progress = elapsedMs / duration;
  return {
    targetLit: elapsedMs <= 0,
    beaconOn: elapsedMs > 0,
    groundRingProgress: progress,
    litAffectedIds: affectedOrder.slice(0, Math.max(steps - 1, 0)),
    strobeProgress: progress,
  };
}

function patchState(elapsedMs: number, affectedOrder: readonly string[]): PhaseState {
  const duration = PHASE_DURATION_MS.patch;
  const steps = completedSteps(elapsedMs, duration, affectedOrder.length + 1);
  return {
    targetLit: steps >= 1,
    beaconOn: elapsedMs < duration,
    groundRingProgress: 0,
    litAffectedIds: affectedOrder.slice(steps),
    strobeProgress: 0,
  };
}

/**
 * Pure and deterministic. elapsedMs is clamped to [0, duration]; Reduced_Motion
 * evaluates at the final state. Rollback is the time-reverse of patch.
 */
export function phaseState(
  phase: AnimationPhase,
  elapsedMs: number,
  affectedOrder: readonly string[],
  reducedMotion: boolean,
): PhaseState {
  if (phase === "idle") return IDLE_STATE;
  const duration = PHASE_DURATION_MS[phase];
  const elapsed = reducedMotion ? duration : clampElapsed(elapsedMs, duration);
  if (phase === "fault") return faultState(elapsed, affectedOrder);
  if (phase === "patch") return patchState(elapsed, affectedOrder);
  return patchState(duration - elapsed, affectedOrder);
}
