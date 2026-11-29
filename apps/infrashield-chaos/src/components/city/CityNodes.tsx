import { useEffect } from "react";
import * as THREE from "three";
import type { CityNode } from "../../adapter.ts";
import { createNightBuildings, createNightGround } from "./nightCity.ts";

interface Props {
  readonly nodes: readonly CityNode[];
  readonly positions: Map<string, THREE.Vector3>;
  readonly scene: THREE.Scene;
}

/** Renders the night-city ground and the buildings as static instanced meshes. */
export function CityNodes({ nodes, positions, scene }: Props) {
  // --- Asphalt ground with faint road markings ---
  useEffect(() => {
    const layer = createNightGround(scene, [...positions.values()]);
    return () => layer.dispose();
  }, [positions, scene]);

  // --- Every building is drawn here; the fault animation lays shells over the target and affected ones ---
  useEffect(() => {
    if (nodes.length === 0) return;

    const layer = createNightBuildings(scene, nodes.map((n) => ({
      id: n.id,
      complexity: n.complexity,
      position: positions.get(n.id) ?? new THREE.Vector3(),
    })));
    return () => layer.dispose();
  }, [nodes, positions, scene]);

  return null;
}
