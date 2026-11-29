import * as THREE from "three";
import type { CityNode } from "../../../adapter.ts";
import { createNightBuildings } from "../nightCity.ts";
import type { NightLayer } from "../nightCity.ts";
import { findBuildingLights } from "../buildingLights.ts";
import type { BuildingLights } from "../buildingLights.ts";
// --- Fixture: a night city with one target, `affected` cascade buildings and two healthy ones ---
export interface FixtureCity {
  readonly nodes: CityNode[];
  readonly positions: Map<string, THREE.Vector3>;
  readonly scene: THREE.Scene;
  readonly lights: BuildingLights;
  readonly order: string[];
  readonly layer: NightLayer;
}
export function makeFixtureCity(affected: number): FixtureCity {
  const order = Array.from({ length: affected }, (_, i) => `aff-${i}`);
  const ids = ["target", ...order, "ok-0", "ok-1"];
  const nodes: CityNode[] = ids.map((id) => ({
    id, name: id, filePath: "a.ts", complexity: 5,
    isFaulted: id === "target", isAffected: id.startsWith("aff-"), centralityScore: 0.5,
  }));
  const positions = new Map(ids.map((id, i) => [id, new THREE.Vector3(i * 4, 0, 0)]));
  const scene = new THREE.Scene();
  const layer = createNightBuildings(scene, nodes.map((n) => ({ id: n.id, complexity: n.complexity, position: positions.get(n.id) as THREE.Vector3 })));
  const lights = findBuildingLights(scene) as BuildingLights;
  return { nodes, positions, scene, lights, order, layer };
}
