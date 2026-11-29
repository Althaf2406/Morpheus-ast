/**
 * Property 17: Affected roads equal exactly the roads incident to an affected building.
 *
 * **Validates: Requirements 10.5**
 */
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { CityEdge, CityNode } from "../../../adapter.ts";
import { touchesAffectedNode } from "../roadAffected";

const layoutArb = fc
  .integer({ min: 1, max: 12 })
  .chain((n) => {
    const ids = Array.from({ length: n }, (_, i) => `n${i}`);
    const idArb = fc.constantFrom(...ids);
    return fc.record({
      affected: fc.subarray(ids),
      pairs: fc.array(fc.tuple(idArb, idArb), { maxLength: 30 }),
      ids: fc.constant(ids),
    });
  });

describe("Property 17: affected roads", () => {
  it("a road is caution-colored exactly when an endpoint is affected", () => {
    fc.assert(
      fc.property(layoutArb, ({ affected, pairs, ids }) => {
        const affectedSet = new Set(affected);
        const nodes: CityNode[] = ids.map((id) => ({
          id,
          name: id,
          filePath: "f.ts",
          complexity: 1,
          isFaulted: false,
          isAffected: affectedSet.has(id),
          centralityScore: 0,
        }));
        const edges: CityEdge[] = pairs.map(([s, t], i) => ({
          id: `e${i}`,
          sourceId: s,
          targetId: t,
          isCyclic: false,
          isCascading: false,
        }));
        const byId = new Map(nodes.map((n) => [n.id, n]));
        const rendered = new Set(edges.filter((e) => touchesAffectedNode(e, byId)).map((e) => e.id));
        const expected = new Set(
          edges.filter((e) => affectedSet.has(e.sourceId) || affectedSet.has(e.targetId)).map((e) => e.id)
        );
        expect(rendered).toEqual(expected);
      }),
      { numRuns: 100 }
    );
  });
});
