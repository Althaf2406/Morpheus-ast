/**
 * Property 13: Target step precedes every affected step, in Reveal_Order.
 *
 * **Validates: Requirements 12.3, 12.8**
 */
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { PHASE_DURATION_MS, phaseState, type PhaseState } from "../phaseReducer";

// --- Helpers ---
const DURATION = PHASE_DURATION_MS.fault;

const orderArb = fc.uniqueArray(fc.string({ minLength: 1, maxLength: 8 }), {
  minLength: 1,
  maxLength: 20,
});

/** Fault-phase states at every whole millisecond from 0 to the duration. */
function timeline(order: readonly string[]): PhaseState[] {
  const states: PhaseState[] = [];
  for (let t = 0; t <= DURATION; t += 1) {
    states.push(phaseState("fault", t, order, false));
  }
  return states;
}

function firstIndex(states: readonly PhaseState[], hit: (s: PhaseState) => boolean): number {
  return states.findIndex(hit);
}

describe("Property 13: step ordering in the fault phase", () => {
  it("lights every affected id no earlier than the target goes dark", () => {
    fc.assert(
      fc.property(orderArb, (order) => {
        const states = timeline(order);
        const targetDark = firstIndex(states, (s) => !s.targetLit);
        expect(targetDark).toBeGreaterThanOrEqual(0);
        for (const id of order) {
          const lit = firstIndex(states, (s) => s.litAffectedIds.includes(id));
          expect(lit).toBeGreaterThanOrEqual(targetDark);
        }
      }),
      { numRuns: 100 }
    );
  });

  it("lights affected ids in Reveal_Order, as a growing prefix", () => {
    fc.assert(
      fc.property(orderArb, (order) => {
        const states = timeline(order);
        const litAt = order.map((id) => firstIndex(states, (s) => s.litAffectedIds.includes(id)));
        for (let i = 1; i < order.length; i += 1) {
          expect(litAt[i - 1]).toBeLessThanOrEqual(litAt[i]);
        }
        let previousCount = 0;
        for (const state of states) {
          expect(state.litAffectedIds).toEqual(order.slice(0, state.litAffectedIds.length));
          expect(state.litAffectedIds.length).toBeGreaterThanOrEqual(previousCount);
          previousCount = state.litAffectedIds.length;
        }
      }),
      { numRuns: 100 }
    );
  });
});
