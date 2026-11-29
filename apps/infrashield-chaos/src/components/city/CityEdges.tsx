import { useEffect } from "react";
import * as THREE from "three";
import type { CityEdge, CityNode } from "../../adapter.ts";
import { PALETTE } from "../../design/tokens.ts";
import { groundPoint, setBoxPose, setSegmentPose } from "./instancePose.ts";
import { touchesAffectedNode } from "./roadAffected.ts";
import { pulseCount, pulseEdgeIndex, pulsePosition, pulseProgress } from "./roadPulses.ts";

// --- Edge color and width constants ---
const COLOR_CASCADING = new THREE.Color(PALETTE.caution);
const COLOR_CYCLIC    = new THREE.Color(PALETTE.info);
const COLOR_NORMAL    = new THREE.Color(PALETTE.sodium);
const MIN_WIDTH       = 0.1;
const WIDTH_PER_CENTRALITY = 0.3;
const ROAD_OPACITY    = 0.45;
const PULSE_SIZE      = 0.28;
const PULSE_LIFT      = 0.12;
const PULSE_COLOR     = new THREE.Color(PALETTE.sodium);

interface Props {
  readonly edges: readonly CityEdge[];
  readonly nodes: readonly CityNode[];
  readonly positions: Map<string, THREE.Vector3>;
  readonly scene: THREE.Scene;
  readonly reducedMotion?: boolean;
  readonly registerTick?: (id: string, tick: ((elapsed: number) => void) | null) => void;
}
const TICK_ID = "road-pulses";

function edgeColor(edge: CityEdge, byId: Map<string, CityNode>): THREE.Color {
  if (edge.isCascading || touchesAffectedNode(edge, byId)) return COLOR_CASCADING;
  if (edge.isCyclic)    return COLOR_CYCLIC;
  return COLOR_NORMAL;
}

/** Road endpoint on the ground below a building. */
function roadEnd(node: CityNode | undefined, positions: Map<string, THREE.Vector3>): THREE.Vector3 {
  const base = node != null ? positions.get(node.id) : undefined;
  return base == null ? new THREE.Vector3() : groundPoint(base);
}

export function CityEdges({ edges, nodes, positions, scene, reducedMotion = false, registerTick }: Props) {
  useEffect(() => {
    // --- Static edges: exclude those connected to faulted nodes (handled by the fault animation) ---
    const faultedIds = new Set(nodes.filter((n) => n.isFaulted).map((n) => n.id));
    const staticEdges = edges.filter(
      (e) => !faultedIds.has(e.sourceId) && !faultedIds.has(e.targetId)
    );
    if (staticEdges.length === 0) return;

    const byId = new Map(nodes.map((n) => [n.id, n]));
    const geo  = new THREE.BoxGeometry(1, 1, 1);
    const mat  = new THREE.MeshBasicMaterial({ transparent: true, opacity: ROAD_OPACITY });
    const mesh = new THREE.InstancedMesh(geo, mat, staticEdges.length);

    staticEdges.forEach((edge, i) => {
      const src = byId.get(edge.sourceId);
      const tgt = byId.get(edge.targetId);
      const centrality = ((src?.centralityScore ?? 0) + (tgt?.centralityScore ?? 0)) / 2;
      setSegmentPose(
        mesh, i, roadEnd(src, positions), roadEnd(tgt, positions),
        MIN_WIDTH + WIDTH_PER_CENTRALITY * centrality
      );
      mesh.setColorAt(i, edgeColor(edge, byId));
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    scene.add(mesh);
    // --- Pulses: one capped InstancedMesh, moved along call direction each tick ---
    const count  = pulseCount(staticEdges.length);
    const pGeo   = new THREE.BoxGeometry(1, 1, 1);
    const pMat   = new THREE.MeshBasicMaterial({ color: PULSE_COLOR });
    const pulses = new THREE.InstancedMesh(pGeo, pMat, Math.max(count, 1));
    pulses.count = count;
    const ends = staticEdges.map(
      (e) => [roadEnd(byId.get(e.sourceId), positions), roadEnd(byId.get(e.targetId), positions)] as const
    );
    const size = { x: PULSE_SIZE, y: PULSE_SIZE, z: PULSE_SIZE };
    const place = (elapsed: number) => {
      for (let k = 0; k < count; k++) {
        const [from, to] = ends[pulseEdgeIndex(k, staticEdges.length)];
        const p = pulsePosition(from, to, pulseProgress(k, elapsed, reducedMotion));
        setBoxPose(pulses, k, { x: p.x, y: p.y + PULSE_LIFT, z: p.z }, size);
      }
    };
    place(0);
    scene.add(pulses);
    registerTick?.(TICK_ID, place);
    return () => {
      registerTick?.(TICK_ID, null);
      scene.remove(pulses);
      pulses.dispose();
      pGeo.dispose();
      pMat.dispose();
      scene.remove(mesh);
      mesh.dispose();
      geo.dispose();
      mat.dispose();
    };
  }, [edges, nodes, positions, scene, reducedMotion, registerTick]);

  return null;
}
