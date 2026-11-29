// @vitest-environment jsdom
/**
 * Property 11: Draw call count for Buildings and Roads is independent of node/edge count.
 *
 * **Validates: Requirements 9.8**
 */
import fc from "fast-check";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import type { CityEdge, CityNode } from "../../../adapter.ts";
import { CityEdges } from "../CityEdges.tsx";
import { createNightBuildings, createNightGround } from "../nightCity.ts";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// --- Helpers ---
/** Visible Mesh/InstancedMesh objects; an InstancedMesh is one draw call regardless of its instance count. */
function countDrawCalls(scene: THREE.Scene): number {
  let calls = 0;
  scene.traverse((o) => {
    if (o instanceof THREE.Mesh && o.visible) calls += 1;
  });
  return calls;
}

function makeCity(nodeCount: number, edgeCount: number) {
  const nodes: CityNode[] = Array.from({ length: nodeCount }, (_, i) => ({
    id: `n${i}`, name: `fn${i}`, filePath: "a.ts", complexity: 1 + (i % 17),
    isFaulted: false, isAffected: false, centralityScore: (i % 5) / 5,
  }));
  const edges: CityEdge[] = Array.from({ length: edgeCount }, (_, i) => ({
    id: `e${i}`, sourceId: `n${i % nodeCount}`, targetId: `n${(i * 7 + 1) % nodeCount}`,
    isCyclic: i % 3 === 0, isCascading: false,
  }));
  const positions = new Map(nodes.map((n, i) => [n.id, new THREE.Vector3((i % 10) * 4, 0, Math.floor(i / 10) * 4)]));
  return { nodes, edges, positions };
}

function drawCallsFor(nodeCount: number, edgeCount: number): number {
  const { nodes, edges, positions } = makeCity(nodeCount, edgeCount);
  const scene = new THREE.Scene();
  const buildings = createNightBuildings(
    scene, nodes.map((n) => ({ id: n.id, complexity: n.complexity, position: positions.get(n.id) as THREE.Vector3 })),
  );
  const ground = createNightGround(scene, [...positions.values()]);
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    act(() => {
      root.render(createElement(CityEdges, { edges, nodes, positions, scene }));
    });
    return countDrawCalls(scene);
  } finally {
    act(() => root.unmount());
    buildings.dispose();
    ground.dispose();
  }
}

describe("Property 11: draw call count independent of node/edge count", () => {
  it("is equal for any two node/edge counts", () => {
    const baseline = drawCallsFor(1, 1);
    expect(baseline).toBe(5); // body + roof outline + ground + roads + pulses
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 60 }), fc.integer({ min: 1, max: 200 }), (nodeCount, edgeCount) => {
        expect(drawCallsFor(nodeCount, edgeCount)).toBe(baseline);
      }),
      { numRuns: 30 },
    );
  });
});
