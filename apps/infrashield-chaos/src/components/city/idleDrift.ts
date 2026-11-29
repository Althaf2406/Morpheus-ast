// Pure idle-drift state: no three.js, no clock access. Callers inject time.

export const IDLE_DRIFT_DELAY_MS = 10_000;
/** Orbit rate once drift is active, in radians per second (slow). */
export const DRIFT_RADIANS_PER_SECOND = 0.05;

export interface IdleState {
  readonly lastInteractionMs: number;
}

export interface DriftOffset {
  /** Azimuth offset in radians to add to the camera orbit angle. */
  readonly azimuth: number;
}

export const NO_DRIFT: DriftOffset = Object.freeze({ azimuth: 0 });

/** Drift is active iff motion is not reduced and the delay has elapsed. */
export function isIdleDriftActive(
  lastInteractionMs: number,
  nowMs: number,
  reducedMotion: boolean,
): boolean {
  return !reducedMotion && nowMs - lastInteractionMs >= IDLE_DRIFT_DELAY_MS;
}

/** Initial idle state, anchored at the injected time. */
export function idleState(nowMs: number): IdleState {
  return { lastInteractionMs: nowMs };
}

/** Any interaction resets the idle timer, which stops drift. */
export function recordInteraction(_state: IdleState, nowMs: number): IdleState {
  return { lastInteractionMs: nowMs };
}

/**
 * Total azimuth offset at `nowMs`. Zero while inactive; once active it grows
 * linearly from the moment the delay elapsed, so drift starts smoothly.
 */
export function driftOffset(
  state: IdleState,
  nowMs: number,
  reducedMotion: boolean,
): DriftOffset {
  if (!isIdleDriftActive(state.lastInteractionMs, nowMs, reducedMotion)) {
    return NO_DRIFT;
  }
  const driftingMs = nowMs - state.lastInteractionMs - IDLE_DRIFT_DELAY_MS;
  return { azimuth: (driftingMs / 1000) * DRIFT_RADIANS_PER_SECOND };
}
