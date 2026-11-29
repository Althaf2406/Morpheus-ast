import type { FadeLayer } from "./faultFades.ts";
import type { EffectTarget, FaultEffects } from "./faultEffects.ts";
import { shellLook } from "./faultShells.ts";
import type { ShellLayer, ShellSpec } from "./faultShells.ts";
import { phaseState } from "./phaseReducer.ts";
import type { AnimationPhase, PhaseState } from "./phaseReducer.ts";
export interface TickParts {
  readonly phase: AnimationPhase;
  readonly reducedMotion: boolean;
  readonly order: readonly string[];
  readonly specs: readonly ShellSpec[];
  readonly shells: ShellLayer;
  readonly fades: FadeLayer;
  readonly effects: FaultEffects;
  readonly target: EffectTarget | null;
  readonly onCascadeReveal?: () => void;
  readonly onPhase?: (state: PhaseState) => void;
}
export interface FaultTick {
  /** `elapsed` is the Render_Loop clock in seconds; the phase clock starts at the first call. */
  readonly tick: (elapsed: number) => void;
  readonly revealed: () => ReadonlySet<string>;
}
/**
 * One phaseState call per frame feeds the shells, roads, beacon, ring, strobe and sweep.
 * The initial state (elapsed 0, or the final state under Reduced_Motion) is applied at once.
 */
export function createFaultTick(parts: TickParts): FaultTick {
  const { phase, reducedMotion, order, specs, shells, fades, effects, target } = parts;
  let epoch = -1;
  let previousLit = -1;
  let revealed: ReadonlySet<string> = new Set();
  const step = (elapsedMs: number): void => {
    const state = phaseState(phase, elapsedMs, order, reducedMotion);
    shells.apply(specs.map((spec) => shellLook(spec, phase, state, order, elapsedMs)));
    fades.tick(elapsedMs / 1000);
    effects.apply(phase, state, order.length, target, elapsedMs);
    const lit = state.litAffectedIds.length;
    if (phase === "fault" && previousLit >= 0) {
      for (let i = previousLit; i < lit; i += 1) parts.onCascadeReveal?.();
    }
    previousLit = lit;
    revealed = new Set(state.litAffectedIds);
    parts.onPhase?.(state);
  };
  step(0);
  return {
    tick: (elapsed) => {
      if (epoch < 0) epoch = elapsed;
      step((elapsed - epoch) * 1000);
    },
    revealed: () => revealed,
  };
}
