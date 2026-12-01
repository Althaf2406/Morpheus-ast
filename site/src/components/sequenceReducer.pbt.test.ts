import { describe, it, expect } from "vitest";
import fc from "fast-check";
import {
  sequenceReducer,
  type SpecimenEvent,
  type SpecimenStep,
} from "./sequenceReducer";

/**
 * Feature: landing-core-story, Property 2: Sequence_Reducer is deterministic and the final step is absorbing
 *
 * **Validates: Requirements 3.2, 3.4, 3.5, 14.1**
 */

const NUM_RUNS = 200;

const stepArb: fc.Arbitrary<SpecimenStep> = fc.constantFrom<SpecimenStep>(0, 1, 2, 3);

const eventArb: fc.Arbitrary<SpecimenEvent> = fc.oneof(
  fc.constant<SpecimenEvent>({ type: "advance" }),
  fc.constant<SpecimenEvent>({ type: "reduced-motion" }),
);

const eventsArb = fc.array(eventArb, { maxLength: 30 });

const run = (start: SpecimenStep, events: readonly SpecimenEvent[]): SpecimenStep =>
  events.reduce<SpecimenStep>(sequenceReducer, start);

describe("Property 2: Sequence_Reducer is deterministic and the final step is absorbing", () => {
  it("returns the same result for the same (step, event) pair", () => {
    fc.assert(
      fc.property(stepArb, eventArb, (step, event) => {
        expect(sequenceReducer(step, event)).toBe(sequenceReducer(step, event));
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("advance never decreases the step, stays within 0..3 and moves at most one step", () => {
    fc.assert(
      fc.property(stepArb, fc.nat({ max: 10 }), (start, count) => {
        let step = start;
        for (let i = 0; i < count; i += 1) {
          const next = sequenceReducer(step, { type: "advance" });
          expect(next).toBeGreaterThanOrEqual(step);
          expect(next).toBeLessThanOrEqual(3);
          expect(next).toBeGreaterThanOrEqual(0);
          expect(next - step).toBeLessThanOrEqual(1);
          expect(next).toBe(step === 3 ? 3 : step + 1);
          step = next;
        }
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("step 3 is absorbing under any event sequence", () => {
    fc.assert(
      fc.property(eventsArb, (events) => {
        expect(run(3, events)).toBe(3);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("reduced-motion always yields step 3", () => {
    fc.assert(
      fc.property(stepArb, (step) => {
        expect(sequenceReducer(step, { type: "reduced-motion" })).toBe(3);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("any event sequence from any start stays within 0..3 and never decreases", () => {
    fc.assert(
      fc.property(stepArb, eventsArb, (start, events) => {
        let step = start;
        for (const event of events) {
          const next = sequenceReducer(step, event);
          expect(next).toBeGreaterThanOrEqual(step);
          expect([0, 1, 2, 3]).toContain(next);
          step = next;
        }
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
