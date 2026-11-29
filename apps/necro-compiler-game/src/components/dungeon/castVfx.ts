// Pure VFX_Reducer: Cast_VFX state as a function of elapsed time, direction
// and Reduced_Motion. Reads and writes no gameplay state (Requirement 11.3, 11.6).
export type VfxDirection = "CAST" | "UNDO";
/**
 * Progress of each phase of the effect, every value monotone in [0, 1] over the
 * CAST timeline. The layer turns progress into visible intensity, so a phase that
 * is 0 (not started) or 1 (finished) draws nothing.
 */
export interface CastVfxState {
  /** Monster flares ember and swells to 1.15. */
  readonly anticipation: number;
  /** Ember beam from above the Altar side down to the monster. */
  readonly beam: number;
  /** Additive ember particle burst. */
  readonly burst: number;
  /** Soft flash on the room floor. */
  readonly flash: number;
  /** Small camera shake (skipped under Reduced_Motion by the layer). */
  readonly shake: number;
  /** Upward dissolve of the monster into ectoplasm particles. */
  readonly dissolve: number;
  /** Rising ectoplasm light column. */
  readonly column: number;
  readonly roomTintFade: number;
  readonly tallyFlash: number;
}
export type VfxPhase = keyof CastVfxState;
export const CAST_VFX_DURATION_MS = 1400;
/** [start, end] in ms of each phase on the CAST timeline. */
export const VFX_PHASES: Readonly<Record<VfxPhase, readonly [number, number]>> = {
  anticipation: [0, 150],
  beam:         [150, 450],
  burst:        [450, 850],
  flash:        [450, 750],
  shake:        [450, 650],
  dissolve:     [450, 1150],
  column:       [450, 1250],
  roomTintFade: [450, 1400],
  tallyFlash:   [450, 1400],
};
function clamp01(value: number): number {
  if (!(value > 0)) return 0;
  return value > 1 ? 1 : value;
}
function phase(ms: number, [start, end]: readonly [number, number]): number {
  return clamp01((ms - start) / (end - start));
}
function stateAt(ms: number): CastVfxState {
  return {
    anticipation: phase(ms, VFX_PHASES.anticipation),
    beam:         phase(ms, VFX_PHASES.beam),
    burst:        phase(ms, VFX_PHASES.burst),
    flash:        phase(ms, VFX_PHASES.flash),
    shake:        phase(ms, VFX_PHASES.shake),
    dissolve:     phase(ms, VFX_PHASES.dissolve),
    column:       phase(ms, VFX_PHASES.column),
    roomTintFade: phase(ms, VFX_PHASES.roomTintFade),
    tallyFlash:   phase(ms, VFX_PHASES.tallyFlash),
  };
}
/**
 * CAST evaluates the timeline at `elapsed`; UNDO evaluates it at
 * `CAST_VFX_DURATION_MS - elapsed`, so `castVfxState(t, "UNDO", false)` equals
 * `castVfxState(D - t, "CAST", false)` exactly (Requirement 11.2). Elapsed time
 * clamps to [0, D]; Reduced_Motion and elapsed >= D both yield the final state
 * for the direction (CAST: all 1, UNDO: all 0) (Requirements 11.4, 11.5).
 */
export function castVfxState(
  elapsedMs: number,
  direction: VfxDirection,
  reducedMotion: boolean,
): CastVfxState {
  const elapsed = reducedMotion
    ? CAST_VFX_DURATION_MS
    : Math.min(Math.max(Number.isFinite(elapsedMs) ? elapsedMs : 0, 0), CAST_VFX_DURATION_MS);
  return stateAt(direction === "CAST" ? elapsed : CAST_VFX_DURATION_MS - elapsed);
}
/** Bell curve on an open phase: 0 at both ends, so an end state draws nothing. */
export function pulse(p: number, attack = 0.15): number {
  if (!(p > 0) || p >= 1) return 0;
  return Math.min(1, p / attack) * (1 - p);
}
