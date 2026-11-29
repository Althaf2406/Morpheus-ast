import * as THREE from "three";
import type { CityNode, CityEdge } from "../adapter";
import { footprintRadius } from "./buildingScale.ts";
import { seedShelves, separatePass, type Field } from "./forceLayoutSeed.ts";

// --- Constants ---

const ITERATIONS = 200;
const ATTRACTION_K = 0.02;
const GRAVITY_K = 0.05; // strong pull toward the centroid keeps the city dense
const MAX_DISPLACEMENT = 1.0;
const SEPARATION_PASSES = 400;

// --- Types ---

export interface CityForceLayoutResult {
  readonly positions: ReadonlyMap<string, THREE.Vector3>;
}

// --- Main export ---

export function computeCityForceLayout(
  nodes: readonly CityNode[],
  edges: readonly CityEdge[]
): CityForceLayoutResult {
  const n = nodes.length;

  if (n === 0) {
    return { positions: new Map() };
  }

  const field: Field = {
    x: new Float64Array(n),
    z: new Float64Array(n),
    r: Float64Array.from(nodes.map((node) => footprintRadius(node.complexity))),
  };
  seedShelves(field);

  const idToIndex = new Map<string, number>(nodes.map((node, i) => [node.id, i]));
  const links: Array<readonly [number, number]> = [];
  for (const edge of edges) {
    const ia = idToIndex.get(edge.sourceId);
    const ib = idToIndex.get(edge.targetId);
    if (ia === undefined || ib === undefined || ia === ib) continue;
    links.push([ia, ib]);
  }

  const fx = new Float64Array(n);
  const fz = new Float64Array(n);

  // --- Iterate: edge springs and gravity, then keep buildings apart ---
  for (let iter = 0; iter < ITERATIONS; iter++) {
    fx.fill(0);
    fz.fill(0);

    for (const [ia, ib] of links) {
      const dx = field.x[ib] - field.x[ia];
      const dz = field.z[ib] - field.z[ia];
      fx[ia] += dx * ATTRACTION_K;
      fz[ia] += dz * ATTRACTION_K;
      fx[ib] -= dx * ATTRACTION_K;
      fz[ib] -= dz * ATTRACTION_K;
    }

    let cx = 0;
    let cz = 0;
    for (let i = 0; i < n; i++) {
      cx += field.x[i];
      cz += field.z[i];
    }
    cx /= n;
    cz /= n;

    for (let i = 0; i < n; i++) {
      fx[i] -= (field.x[i] - cx) * GRAVITY_K;
      fz[i] -= (field.z[i] - cz) * GRAVITY_K;
      const len = Math.hypot(fx[i], fz[i]);
      const scale = len > MAX_DISPLACEMENT ? MAX_DISPLACEMENT / len : 1;
      field.x[i] += fx[i] * scale;
      field.z[i] += fz[i] * scale;
    }

    separatePass(field);
  }

  // --- Hard-separation pass: guarantee no overlap ---
  for (let pass = 0; pass < SEPARATION_PASSES; pass++) {
    if (!separatePass(field)) break;
  }

  // --- Build result map on the flat plane ---
  const result = new Map<string, THREE.Vector3>();
  nodes.forEach((node, i) => {
    result.set(node.id, new THREE.Vector3(field.x[i], 0, field.z[i]));
  });

  return { positions: result };
}
