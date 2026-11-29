// Pure Ambient_Layer drift: horizontal offset as a function of elapsed time
// and Reduced_Motion (Requirement 13.4). Reads and writes no other state.

export interface DriftOffset {
  readonly x: number;
  readonly z: number;
}

export const DRIFT_AMPLITUDE = 2.5;
const DRIFT_SPEED_X = 0.12;
const DRIFT_SPEED_Z = 0.09;

const FROZEN: DriftOffset = Object.freeze({ x: 0, z: 0 });

/**
 * Offset applied to a drifting element. `phase` desynchronizes elements.
 * Under Reduced_Motion the offset is the same for every `time`.
 */
export function driftOffset(time: number, reducedMotion: boolean, phase = 0): DriftOffset {
  if (reducedMotion) return FROZEN;
  return {
    x: Math.sin(time * DRIFT_SPEED_X + phase) * DRIFT_AMPLITUDE,
    z: Math.cos(time * DRIFT_SPEED_Z + phase) * DRIFT_AMPLITUDE,
  };
}
