/**
 * Property 18: Annunciator lit set matches the Scene's affected set at every elapsed time.
 *
 * **Validates: Requirements 10.6, 12.8**
 */
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { litIdsFromCount, orderLamps } from "../../../design/components/annunciatorOrder";
import { phaseState, type AnimationPhase } from "../phaseReducer";
import { revealOrder } from "../revealOrder";
import { litLampIds, type SceneSync } from "../sceneSync";

// --- Generators ---
const idArb = fc.constantFrom("a", "b", "c", "d", "e", "f", "g", "h");
const phaseArb = fc.constantFrom<AnimationPhase>("idle", "fault", "patch", "rollback");
const elapsedArb = fc.oneof(
  fc.integer({ min: -500, max: 2500 }),
  fc.double({ min: -10, max: 3000, noNaN: true }),
);
const faultArb = fc.record({
  targetFunctionId: idArb,
  cascadePath: fc.array(
    fc.record({
      functionId: idArb,
      reason: fc.constant("NO_TRY_CATCH" as const),
      depth: fc.nat({ max: 8 }),
    }),
    { maxLength: 8 },
  ),
  affectedNodes: fc.array(idArb, { maxLength: 8 }),
});

/** What the Annunciator renders: ids of lamps whose lit flag is set. */
function renderedLitIds(sync: SceneSync): string[] {
  const lamps = orderLamps(sync.targetId, sync.order, (id) => id);
  const lit = litLampIds(sync);
  return lamps.filter((lamp) => lit.has(lamp.id)).map((lamp) => lamp.id);
}

describe("Property 18: Annunciator and Scene sync", () => {
  it("lit lamp ids, excluding the target, equal phaseState litAffectedIds as a set", () => {
    fc.assert(
      fc.property(faultArb, phaseArb, elapsedArb, fc.boolean(), (fault, phase, elapsed, reduced) => {
        const order = revealOrder(fault);
        const state = phaseState(phase, elapsed, order, reduced);
        const sync: SceneSync = { phase, targetId: fault.targetFunctionId, order, state };
        const lit = renderedLitIds(sync).filter((id) => id !== fault.targetFunctionId);
        expect(new Set(lit)).toEqual(new Set(state.litAffectedIds));
        expect(lit.length).toBe(state.litAffectedIds.length);
      }),
    );
  });

  it("the target lamp is lit exactly when the scene's target lights are cut", () => {
    fc.assert(
      fc.property(faultArb, phaseArb, elapsedArb, (fault, phase, elapsed) => {
        const order = revealOrder(fault);
        const state = phaseState(phase, elapsed, order, false);
        const sync: SceneSync = { phase, targetId: fault.targetFunctionId, order, state };
        expect(renderedLitIds(sync).includes(fault.targetFunctionId)).toBe(!state.targetLit);
      }),
    );
  });

  it("without a running scene every lamp is lit", () => {
    fc.assert(
      fc.property(faultArb, (fault) => {
        const lamps = orderLamps(fault.targetFunctionId, revealOrder(fault), (id) => id);
        expect(litIdsFromCount(lamps, lamps.length).size).toBe(lamps.length);
      }),
    );
  });
});
