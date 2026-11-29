import * as THREE from "three";
import type { RoomSize } from "../../adapter.ts";
import { STONE_FLOOR_FRAGMENT, STONE_FLOOR_VERTEX } from "../../shaders/index.ts";
import type { DungeonRoom } from "../../adapter.ts";
import { createRoomColors, type RoomColors } from "./roomColors.ts";
import { buildRoomParts, type PartBox } from "./roomParts.ts";
import type { RoomTint } from "./roomTint.ts";
import { scaleWalls, tintedStone } from "./roomTinting.ts";

// --- Room extents: footprint is about 0.75x the SIZE_RADIUS spacing in forceLayout.ts, so rooms sit close with a visible gap ---
export const ROOM_SCALE: Record<RoomSize, [number, number, number]> = {
  SMALL:  [5.7, 4.8, 5.7],
  MEDIUM: [8.7, 6.6, 8.7],
  LARGE:  [12.0, 9.6, 12.0],
  BOSS:   [19.2, 14.4, 19.2],
};

// --- Group definition ---
interface SizeGroup {
  readonly size:              RoomSize;
  readonly color:             number;
  readonly emissive:          number;
  readonly emissiveIntensity: number;
}
const SIZE_GROUPS: readonly SizeGroup[] = [
  { size: "SMALL",  color: 0x3a3a5c, emissive: 0x1a1a2e, emissiveIntensity: 0.15 },
  { size: "MEDIUM", color: 0x5a4636, emissive: 0x2a1a10, emissiveIntensity: 0.15 },
  { size: "LARGE",  color: 0x7a5a40, emissive: 0x3a2010, emissiveIntensity: 0.15 },
  { size: "BOSS",   color: 0xb01818, emissive: 0x8b0000, emissiveIntensity: 0.60 },
];

// --- Stone floor: the per-instance color multiplies uColor in the shader (room tint) ---
function createFloorMaterial(color: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader:   STONE_FLOOR_VERTEX,
    fragmentShader: STONE_FLOOR_FRAGMENT,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      { uColor: { value: new THREE.Color(color).multiplyScalar(0.45) } },
    ]),
    fog: true,
  });
}

// --- Instancing ---
function instance(
  geo: THREE.BufferGeometry, mat: THREE.Material, boxes: readonly PartBox[], colors?: readonly THREE.Color[],
): THREE.InstancedMesh | null {
  if (boxes.length === 0) return null;
  const mesh   = new THREE.InstancedMesh(geo, mat, boxes.length);
  const matrix = new THREE.Matrix4();
  const quat   = new THREE.Quaternion();
  boxes.forEach((b, i) => {
    matrix.compose(new THREE.Vector3(b.x, b.y, b.z), quat, new THREE.Vector3(b.sx, b.sy, b.sz));
    mesh.setMatrixAt(i, matrix);
    const color = colors?.[i];
    if (color !== undefined) mesh.setColorAt(i, color);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

/** Floor multiplier that turns the group color into the tinted stone color. */
function floorRatio(group: number, stone: THREE.Color): THREE.Color {
  const base = new THREE.Color(group);
  return new THREE.Color(stone.r / base.r, stone.g / base.g, stone.b / base.b);
}

/** Adds the room instanced meshes to the scene and returns a disposer. Room colors register in `colors`. */
export function buildRoomMeshes(
  rooms: readonly DungeonRoom[],
  positions: ReadonlyMap<string, THREE.Vector3>,
  scene: THREE.Scene,
  tints: ReadonlyMap<string, RoomTint> = new Map(),
  colors: RoomColors = createRoomColors(),
): () => void {
  const geo       = new THREE.BoxGeometry(1, 1, 1);
  const meshes:    THREE.InstancedMesh[] = [];
  const materials: THREE.Material[]      = [];
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0x300000, emissive: 0xff1a1a, emissiveIntensity: 2.2, roughness: 0.5,
  });
  materials.push(runeMat);
  for (const group of SIZE_GROUPS) {
    const groupRooms = rooms.filter((r) => r.size === group.size);
    if (groupRooms.length === 0) continue;
    const stone = new THREE.MeshStandardMaterial({
      color:             new THREE.Color(1, 1, 1), // per-room color comes from instance colors
      emissive:          group.emissive,
      emissiveIntensity: group.emissiveIntensity,
      roughness:         0.80,
      metalness:         0.10,
    });
    const floorMat = createFloorMaterial(group.color);
    materials.push(stone, floorMat);
    const floor: PartBox[] = [], walls: PartBox[] = [], pillars: PartBox[] = [], runes: PartBox[] = [];
    const floorColors: THREE.Color[] = [], wallColors: THREE.Color[] = [], pillarColors: THREE.Color[] = [];
    const spans: { id: string; floor: number; walls: number; pillars: number; color: THREE.Color }[] = [];
    for (const room of groupRooms) {
      const pos   = positions.get(room.id) ?? new THREE.Vector3();
      const parts = buildRoomParts(pos, ROOM_SCALE[room.size], room.size === "BOSS");
      const tint  = tints.get(room.id);
      const stoneColor = tintedStone(group.color, tint);
      spans.push({ id: room.id, floor: floor.length, walls: walls.length, pillars: pillars.length, color: stoneColor });
      floor.push(...parts.floor);
      walls.push(...scaleWalls(parts.walls, pos.y, tint?.wallHeightScale ?? 1));
      pillars.push(...parts.pillars);
      parts.floor.forEach(() => floorColors.push(floorRatio(group.color, stoneColor)));
      parts.walls.forEach(() => wallColors.push(stoneColor));
      parts.pillars.forEach(() => pillarColors.push(stoneColor));
      runes.push(...parts.runes);
    }
    const floorMesh  = instance(geo, floorMat, floor, floorColors);
    const wallMesh   = instance(geo, stone, walls, wallColors);
    const pillarMesh = instance(geo, stone, pillars, pillarColors);
    spans.forEach((span, i) => {
      const next = spans[i + 1];
      const add = (mesh: THREE.InstancedMesh | null, from: number, to: number | undefined, total: number, color: THREE.Color) => {
        if (mesh !== null && (to ?? total) > from) colors.add(span.id, mesh, from, (to ?? total) - from, color);
      };
      add(floorMesh, span.floor, next?.floor, floor.length, floorColors[span.floor] ?? span.color);
      add(wallMesh, span.walls, next?.walls, walls.length, span.color);
      add(pillarMesh, span.pillars, next?.pillars, pillars.length, span.color);
    });
    for (const mesh of [floorMesh, wallMesh, pillarMesh, instance(geo, runeMat, runes)]) {
      if (mesh == null) continue;
      scene.add(mesh);
      meshes.push(mesh);
    }
  }
  return () => {
    meshes.forEach((mesh) => {
      scene.remove(mesh);
      mesh.dispose();
    });
    materials.forEach((m) => m.dispose());
    geo.dispose();
  };
}
