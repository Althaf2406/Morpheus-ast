// --- Gauge constants ---
export const GAUGE_MIN_ANGLE_DEG = -120;
export const GAUGE_MAX_ANGLE_DEG = 120;

// --- Pure functions ---

/** Clamps to [0, 100]; non-finite input (NaN, +/-Infinity) maps to 0. */
export function clampGauge(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

/** Linear map of a clamped 0..100 value onto [GAUGE_MIN_ANGLE_DEG, GAUGE_MAX_ANGLE_DEG]. */
export function needleAngle(clamped: number): number {
  const t = clamped / 100;
  return GAUGE_MIN_ANGLE_DEG + t * (GAUGE_MAX_ANGLE_DEG - GAUGE_MIN_ANGLE_DEG);
}
