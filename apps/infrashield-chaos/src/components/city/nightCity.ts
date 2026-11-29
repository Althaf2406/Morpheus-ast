import * as THREE from "three";
import { PALETTE } from "../../design/tokens.ts";
import { buildingHeight, buildingWidth } from "../../layout/buildingScale.ts";
import { setBoxPose } from "./instancePose.ts";
import { createBuildingLights } from "./buildingLights.ts";
import { injectShader } from "./nightInject.ts";
import {
  FACADE_FRAGMENT_BODY, FACADE_FRAGMENT_DECL, FACADE_VERTEX_BODY, FACADE_VERTEX_DECL,
  GROUND_FRAGMENT_BODY, GROUND_FRAGMENT_DECL, GROUND_VERTEX_BODY, GROUND_VERTEX_DECL,
  ROOF_FRAGMENT_BODY, ROOF_FRAGMENT_DECL, ROOF_VERTEX_BODY, ROOF_VERTEX_DECL,
} from "./nightShaders.ts";
import { WINDOW_CELLS, windowColumns, windowLevels } from "./windowGrid.ts";

// --- Constants ---

const ROOF_OUTLINE_THICKNESS = 0.08;
const ROOF_OUTLINE_MARGIN    = 0.12;
const GROUND_MARGIN          = 40;
const MIN_GROUND_SIZE        = 80;
const WINDOW_GLOW            = 1.2;
const STATE_HEALTHY          = 0;

export interface NightBuilding {
  readonly id: string;
  readonly complexity: number;
  readonly position: THREE.Vector3;
}

export interface NightLayer {
  readonly dispose: () => void;
}

/** One row per building, one byte per window cell (0 = dark, else brightness). */
function cellsTexture(buildings: readonly NightBuilding[]): THREE.DataTexture {
  const data = new Uint8Array(buildings.length * WINDOW_CELLS);
  buildings.forEach((b, row) => {
    windowLevels(b.id, WINDOW_CELLS).forEach((level, cell) => { data[row * WINDOW_CELLS + cell] = Math.round(level * 255); });
  });
  const texture = new THREE.DataTexture(data, WINDOW_CELLS, buildings.length, THREE.RedFormat);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}

// --- Buildings: dark concrete, fine window grid with per-building state, roof outline (2 draw calls total) ---

/** Adds the building InstancedMesh and its roof-outline InstancedMesh; draw calls do not grow with count. */
export function createNightBuildings(scene: THREE.Scene, buildings: readonly NightBuilding[]): NightLayer {
  const count = buildings.length;
  const geo   = new THREE.BoxGeometry(1, 1, 1);
  geo.setAttribute("aIndex", new THREE.InstancedBufferAttribute(new Float32Array(buildings.map((_, i) => i)), 1));
  const dims  = new Float32Array(count * 3);
  const state = new THREE.InstancedBufferAttribute(new Float32Array(count).fill(STATE_HEALTHY), 1);
  const cells = cellsTexture(buildings);

  const bodyMat = new THREE.MeshStandardMaterial({ color: PALETTE.board, roughness: 0.9, metalness: 0 });
  injectShader(
    bodyMat,
    { uCells: { value: cells }, uLight: { value: new THREE.Color(PALETTE.sodium).multiplyScalar(WINDOW_GLOW) },
      uAffected: { value: new THREE.Color(PALETTE.caution).multiplyScalar(WINDOW_GLOW) }, uCount: { value: count } },
    "night-facade",
    { vDecl: FACADE_VERTEX_DECL, vBody: FACADE_VERTEX_BODY, fDecl: FACADE_FRAGMENT_DECL, fBody: FACADE_FRAGMENT_BODY, fAnchor: "#include <emissivemap_fragment>" },
  );
  // White base: the roof outline color comes from per-instance colors (rail or caution) set by the building lights.
  const roofMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1) });
  injectShader(roofMat, {}, "night-roof", {
    vDecl: ROOF_VERTEX_DECL, vBody: ROOF_VERTEX_BODY, fDecl: ROOF_FRAGMENT_DECL, fBody: ROOF_FRAGMENT_BODY, fAnchor: "#include <color_fragment>",
  });
  const body = new THREE.InstancedMesh(geo, bodyMat, count);
  const roof = new THREE.InstancedMesh(geo, roofMat, count);

  buildings.forEach((b, i) => {
    const height = buildingHeight(b.complexity);
    const width  = buildingWidth(b.complexity);
    dims.set([width, height, windowColumns(width)], i * 3);
    setBoxPose(body, i, { x: b.position.x, y: height / 2, z: b.position.z }, { x: width, y: height, z: width });
    setBoxPose(
      roof, i,
      { x: b.position.x, y: height + ROOF_OUTLINE_THICKNESS / 2, z: b.position.z },
      { x: width + ROOF_OUTLINE_MARGIN, y: ROOF_OUTLINE_THICKNESS, z: width + ROOF_OUTLINE_MARGIN },
    );
  });
  geo.setAttribute("aDims", new THREE.InstancedBufferAttribute(dims, 3));
  geo.setAttribute("aState", state);
  const lights = createBuildingLights(buildings.map((b) => b.id), state, roof);
  body.userData = { nodeIds: buildings.map((b) => b.id), lights };
  scene.add(body, roof);

  return {
    dispose: () => {
      lights.release();
      scene.remove(body, roof);
      body.dispose(); roof.dispose();
      geo.dispose(); bodyMat.dispose(); roofMat.dispose(); cells.dispose();
    },
  };
}

// --- Ground: dark asphalt with faint road markings (1 draw call) ---

/** Adds one asphalt plane sized to the city's bounds. */
export function createNightGround(scene: THREE.Scene, points: readonly THREE.Vector3[]): NightLayer {
  const box = new THREE.Box3().setFromPoints(points.length > 0 ? [...points] : [new THREE.Vector3()]);
  const size   = Math.max(MIN_GROUND_SIZE, box.max.x - box.min.x + GROUND_MARGIN, box.max.z - box.min.z + GROUND_MARGIN);
  const center = box.getCenter(new THREE.Vector3());

  const geo = new THREE.PlaneGeometry(size, size);
  const mat = new THREE.MeshStandardMaterial({ color: PALETTE.night, roughness: 1, metalness: 0 });
  injectShader(mat, { uMarking: { value: new THREE.Color(PALETTE.rail) } }, "night-ground", {
    vDecl: GROUND_VERTEX_DECL, vBody: GROUND_VERTEX_BODY,
    fDecl: GROUND_FRAGMENT_DECL, fBody: GROUND_FRAGMENT_BODY, fAnchor: "#include <color_fragment>",
  });
  const ground = new THREE.Mesh(geo, mat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(center.x, 0, center.z);
  scene.add(ground);

  return { dispose: () => { scene.remove(ground); geo.dispose(); mat.dispose(); } };
}
