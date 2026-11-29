/**
 * Property 20: Selection_Marker tracks the selected id exactly.
 *
 * **Validates: Requirements 13.3, 13.4**
 */
import fc from "fast-check";
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { createSelectionMarker, selectionMarkerPosition } from "../selectionMarker";

// --- Generators ---
const coord = fc.double({ min: -1000, max: 1000, noNaN: true });
const positionsArb = fc
  .dictionary(fc.string({ minLength: 1, maxLength: 8 }), fc.record({ x: coord, z: coord }), { maxKeys: 20 })
  .map((d) => new Map(Object.entries(d)));
const scenarioArb = positionsArb.chain((positions) => {
  const ids = [...positions.keys()];
  const selected: fc.Arbitrary<string | null> =
    ids.length > 0
      ? fc.oneof(fc.constant(null), fc.constantFrom(...ids), fc.constant("\u0000absent"))
      : fc.constantFrom<string | null>(null, "\u0000absent");
  return selected.map((selectedId) => ({ positions, selectedId }));
});

describe("Property 20: Selection_Marker tracks the selected id", () => {
  it("position is the selected node's position, or null when unselected or absent", () => {
    fc.assert(
      fc.property(scenarioArb, ({ positions, selectedId }) => {
        const pos = selectionMarkerPosition(selectedId, positions);
        const expected = selectedId == null ? undefined : positions.get(selectedId);
        if (expected == null) expect(pos).toBeNull();
        else expect(pos).toEqual({ x: expected.x, z: expected.z });
      }),
      { numRuns: 100 }
    );
  });

  it("mesh is visible at the selected position exactly when the id is present", () => {
    const scene = new THREE.Scene();
    const marker = createSelectionMarker(scene);
    try {
      fc.assert(
        fc.property(scenarioArb, ({ positions, selectedId }) => {
          marker.update(selectedId, positions);
          const expected = selectedId == null ? undefined : positions.get(selectedId);
          expect(marker.mesh.visible).toBe(expected != null);
          if (expected != null) {
            expect(marker.mesh.position.x).toBe(expected.x);
            expect(marker.mesh.position.z).toBe(expected.z);
          }
        }),
        { numRuns: 100 }
      );
    } finally {
      marker.dispose();
    }
  });
});
