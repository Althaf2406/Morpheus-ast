/**
 * Property-based test for Summoning_Circle selection tracking.
 *
 * **Feature: necro-visual-world, Property 11: Summoning Circle tracks selection**
 * **Validates: Requirements 9.1, 9.3**
 */
import * as fc from "fast-check";
import * as THREE from "three";
import { describe, it, expect } from "vitest";
import { createSummoningCircle } from "../summoningCircle.ts";
import type { InstanceSpot } from "../monsterPicker.ts";

const coord = fc.double({ min: -100, max: 100, noNaN: true });
const spotArb = fc.record({
  position: fc.tuple(coord, coord, coord).map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  radius: fc.double({ min: 0.1, max: 5, noNaN: true }),
});
/** A selection is an index into the spots, or null for no selection. */
const caseArb = fc.record({
  spots: fc.array(spotArb, { minLength: 1, maxLength: 12 }),
  pick: fc.option(fc.nat(), { nil: null }),
});

function applySelection(
  circle: ReturnType<typeof createSummoningCircle>,
  spot: InstanceSpot | null,
): void {
  if (spot === null) circle.hide();
  else circle.show(spot);
}

describe("Property 11: Summoning Circle tracks selection", () => {
  it("is visible at the selected spot, hidden when nothing is selected", () => {
    fc.assert(
      fc.property(caseArb, fc.boolean(), ({ spots, pick }, reduced) => {
        const circle = createSummoningCircle(new THREE.Scene(), reduced);
        const spot = pick === null ? null : spots[pick % spots.length];
        applySelection(circle, spot);
        if (spot === null) {
          expect(circle.mesh.visible).toBe(false);
        } else {
          expect(circle.mesh.visible).toBe(true);
          expect(circle.mesh.position.x).toBeCloseTo(spot.position.x, 9);
          expect(circle.mesh.position.y).toBeCloseTo(spot.position.y - spot.radius, 9);
          expect(circle.mesh.position.z).toBeCloseTo(spot.position.z, 9);
        }
        circle.dispose();
      }),
      { numRuns: 100 },
    );
  });

  it("follows a sequence of selection changes", () => {
    fc.assert(
      fc.property(
        fc.array(spotArb, { minLength: 1, maxLength: 6 }),
        fc.array(fc.option(fc.nat(), { nil: null }), { minLength: 1, maxLength: 10 }),
        (spots, picks) => {
          const circle = createSummoningCircle(new THREE.Scene(), false);
          for (const pick of picks) {
            const spot = pick === null ? null : spots[pick % spots.length];
            applySelection(circle, spot);
            expect(circle.mesh.visible).toBe(spot !== null);
            if (spot !== null) expect(circle.mesh.position.x).toBeCloseTo(spot.position.x, 9);
          }
          circle.dispose();
        },
      ),
      { numRuns: 100 },
    );
  });
});

describe("Summoning Circle cases", () => {
  it("starts hidden", () => {
    const circle = createSummoningCircle(new THREE.Scene(), false);
    expect(circle.mesh.visible).toBe(false);
    circle.dispose();
  });
});
