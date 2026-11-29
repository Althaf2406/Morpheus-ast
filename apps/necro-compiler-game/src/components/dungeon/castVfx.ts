// Pure VFX_Reducer: Cast_VFX state as a function of elapsed time, direction
// and Reduced_Motion. Reads and writes no gameplay state (Requirement 11.3, 11.6).

export type VfxDirection = "CAST" | "UNDO";

export interface CastVfxState {
  readonly beam: number; // 0..1
  readonly burst: number; // 0..1
  readonly dissolve: number; // 0..1, upward dissolve of the monster
  readonly roomTintFade: number; // 0..1
  readonly tallyFlash: number; // 0..1
}

export const CAST_VFX_DURATION_MS = 900;

function clamp01(value: number): number {
  if (!(value > 0)) return 0;
  return value > 1 ? 1 : value;
}

/** Shared easing curve (smoothstep) over progress `p` in [0, 1]. */
function ease(p: number): number {
  return p * p * (3 - 2 * p);
}

function stateAt(p: number): CastVfxState {
  const v = ease(clamp01(p));
  return { beam: v, burst: v, dissolve: v, roomTintFade: v, tallyFlash: v };
}

/**
 * CAST evaluates the curve at `p = elapsed / 900`; UNDO evaluates it at
 * `1 - p`, computed from `900 - elapsed` so that
 * `castVfxState(t, "UNDO", false)` equals `castVfxState(900 - t, "CAST", false)`
 * exactly (Requirement 11.2). Elapsed time clamps to [0, 900]; Reduced_Motion
 * and elapsed >= 900 both yield the final state for the direction
 * (CAST: all 1, UNDO: all 0) (Requirements 11.4, 11.5).
 */
export function castVfxState(
  elapsedMs: number,
  direction: VfxDirection,
  reducedMotion: boolean,
): CastVfxState {
  const elapsed = reducedMotion
    ? CAST_VFX_DURATION_MS
    : Math.min(Math.max(Number.isFinite(elapsedMs) ? elapsedMs : 0, 0), CAST_VFX_DURATION_MS);
  const effective = direction === "CAST" ? elapsed : CAST_VFX_DURATION_MS - elapsed;
  return stateAt(effective / CAST_VFX_DURATION_MS);
}
