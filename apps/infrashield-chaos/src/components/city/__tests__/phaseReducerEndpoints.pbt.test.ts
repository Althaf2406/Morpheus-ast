import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { PHASE_DURATION_MS, phaseState, type AnimationPhase, type PhaseState } from "../phaseReducer";

// --- Generators ---

type ActivePhase = Exclude<AnimationPhase, "idle">;

const phaseArb = fc.constantFrom<ActivePhase>("fault", "patch", "rollback");

const orderArb = fc.array(fc.string({ maxLength: 8 }), { maxLength: 30 });

const zeroArb = fc.constantFrom(0, -0);

/** Offsets at or beyond the phase duration, including infinity. */
const overshootArb = fc.oneof(
  fc.double({ min: 0, max: 100000, noNaN: true }),
  fc.constant(0),
  fc.constant(Number.POSITIVE_INFINITY),
);

// --- Documented endpoint states ---

const CALM: PhaseState = {
  targetLit: true,
  beaconOn: false,
  groundRingProgress: 0,
  litAffectedIds: [],
  strobeProgress: 0,
};

/** Fault start and patch final: everything calm. Patch start and fault final: fully faulted. */
function faulted(order: readonly string[], progress: number): PhaseState {
  return {
    targetLit: false,
    beaconOn: true,
    groundRingProgress: progress,
    litAffectedIds: order,
    strobeProgress: progress,
  };
}

function startState(phase: ActivePhase, order: readonly string[]): PhaseState {
  if (phase === "fault") return CALM;
  if (phase === "patch") return { ...faulted(order, 0), groundRingProgress: 0, strobeProgress: 0 };
  // Rollback starts where patch ends.
  return CALM;
}

function finalState(phase: ActivePhase, order: readonly string[]): PhaseState {
  if (phase === "fault") return faulted(order, 1);
  if (phase === "patch") return CALM;
  // Rollback ends where patch starts.
  return { ...faulted(order, 0), groundRingProgress: 0, strobeProgress: 0 };
}

// --- Property 14 ---

describe("Phase_Reducer start and end states", () => {
  /**
   * Feature: infrashield-visual-world, Property 14: Elapsed time 0 yields the start state; elapsed time at or beyond duration yields the final state
   * **Validates: Requirements 12.4**
   */
  it("returns the documented start state at elapsed time 0", () => {
    fc.assert(
      fc.property(phaseArb, zeroArb, orderArb, (phase, zero, order) => {
        expect(phaseState(phase, zero, order, false)).toEqual(startState(phase, order));
      }),
      { numRuns: 200 },
    );
  });

  /**
   * Feature: infrashield-visual-world, Property 14: Elapsed time 0 yields the start state; elapsed time at or beyond duration yields the final state
   * **Validates: Requirements 12.5**
   */
  it("returns the same documented final state for any two elapsed times at or beyond the duration", () => {
    fc.assert(
      fc.property(phaseArb, overshootArb, overshootArb, orderArb, (phase, extraA, extraB, order) => {
        const duration = PHASE_DURATION_MS[phase];
        const a = phaseState(phase, duration + extraA, order, false);
        const b = phaseState(phase, duration + extraB, order, false);
        expect(a).toEqual(b);
        expect(a).toEqual(finalState(phase, order));
      }),
      { numRuns: 200 },
    );
  });
});
