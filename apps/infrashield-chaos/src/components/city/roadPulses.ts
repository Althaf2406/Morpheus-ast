// Pure helpers for the capped road light-pulse system (no Three.js dependency).

/** Hard cap on concurrently active road pulses, regardless of edge count. */
export const MAX_ROAD_PULSES = 64;
/** Seconds a pulse needs to travel from source to target. */
export const PULSE_PERIOD_S = 3;
/** Pulse progress used when reduced motion is active (static, mid-road). */
export const REDUCED_MOTION_T = 0.5;

export interface Point3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Number of pulse instances for a road count: one per road, never above the cap. */
export function pulseCount(edgeCount: number): number {
  if (!Number.isFinite(edgeCount) || edgeCount <= 0) return 0;
  return Math.min(Math.floor(edgeCount), MAX_ROAD_PULSES);
}

/** Road index carried by pulse `k`; spreads pulses evenly across all roads. */
export function pulseEdgeIndex(k: number, edgeCount: number): number {
  const n = pulseCount(edgeCount);
  return n === 0 ? -1 : Math.floor((k * Math.floor(edgeCount)) / n);
}

/** Progress in [0, 1) along the road (source to target), staggered per pulse. */
export function pulseProgress(k: number, elapsedS: number, reducedMotion: boolean): number {
  if (reducedMotion) return REDUCED_MOTION_T;
  const offset = (k * 0.618033988749895) % 1;
  const t = (elapsedS / PULSE_PERIOD_S + offset) % 1;
  return t < 0 ? t + 1 : t;
}

/** Linear interpolation between two points. */
export function pulsePosition(from: Point3, to: Point3, t: number): Point3 {
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
    z: from.z + (to.z - from.z) * t,
  };
}
