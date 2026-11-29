import * as THREE from "three";
// --- Pooled Cast_VFX meshes: built once per layer, reused for every cast and undo. No lights. ---
export type GlowShape = "flat" | "vertical" | "radial";
export interface GlowMaterial extends THREE.ShaderMaterial {
  readonly uniforms: { uColor: { value: THREE.Color }; uOpacity: { value: number } };
}
const GLOW_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
/** Fragment falloff per shape: flat, fading towards the top (uv.y), or soft radial disc. */
function glowFragment(shape: GlowShape): string {
  const falloff = shape === "vertical"
    ? "pow(1.0 - vUv.y, 0.8)"
    : shape === "radial" ? "pow(1.0 - smoothstep(0.0, 0.5, length(vUv - 0.5)), 2.0)" : "1.0";
  return /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying vec2 vUv;
void main() {
  gl_FragColor = vec4(uColor * uOpacity * ${falloff}, 1.0);
}`;
}
/** Additive glow: black adds nothing, so opacity scales the color and the alpha stays 1. */
export function glowMaterial(shape: GlowShape): GlowMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: GLOW_VERTEX,
    fragmentShader: glowFragment(shape),
    uniforms: { uColor: { value: new THREE.Color() }, uOpacity: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  }) as GlowMaterial;
}
// --- Particles: one Points object (one draw call), soft round sprites, per-particle color ---
const POINT_VERTEX = /* glsl */ `
attribute vec3 aColor;
attribute float aSize;
varying vec3 vColor;
void main() {
  vColor = aColor;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * 600.0 / max(0.1, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const POINT_FRAGMENT = /* glsl */ `
varying vec3 vColor;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = 1.0 - smoothstep(0.15, 0.5, d);
  gl_FragColor = vec4(vColor * a, 1.0);
}`;
export interface ParticleBuffers {
  readonly positions: THREE.BufferAttribute;
  readonly colors: THREE.BufferAttribute;
  readonly sizes: THREE.BufferAttribute;
}
export interface VfxMeshes {
  readonly flare: THREE.Mesh<THREE.SphereGeometry, GlowMaterial>;
  readonly beamCore: THREE.Mesh<THREE.CylinderGeometry, GlowMaterial>;
  readonly beamHalo: THREE.Mesh<THREE.CylinderGeometry, GlowMaterial>;
  readonly column: THREE.Mesh<THREE.CylinderGeometry, GlowMaterial>;
  readonly floor: THREE.Mesh<THREE.PlaneGeometry, GlowMaterial>;
  readonly points: THREE.Points;
  readonly particles: ParticleBuffers;
  readonly all: readonly THREE.Object3D[];
  hideAll(): void;
  dispose(): void;
}
// --- Sizes (world units; the beam is 0.25 wide) ---
const BEAM_CORE_RADIUS = 0.125;
const BEAM_HALO_RADIUS = 0.34;
export function createVfxMeshes(scene: THREE.Scene, particleCount: number): VfxMeshes {
  const flare = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), glowMaterial("flat"));
  const beamCore = new THREE.Mesh(new THREE.CylinderGeometry(BEAM_CORE_RADIUS, BEAM_CORE_RADIUS, 1, 12, 1, true), glowMaterial("flat"));
  const beamHalo = new THREE.Mesh(new THREE.CylinderGeometry(BEAM_HALO_RADIUS, BEAM_HALO_RADIUS, 1, 16, 1, true), glowMaterial("flat"));
  const columnGeometry = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true);
  columnGeometry.translate(0, 0.5, 0); // base at the origin, grows upward
  const column = new THREE.Mesh(columnGeometry, glowMaterial("vertical"));
  const floorGeometry = new THREE.PlaneGeometry(2, 2);
  floorGeometry.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(floorGeometry, glowMaterial("radial"));
  const pointGeometry = new THREE.BufferGeometry();
  const particles: ParticleBuffers = {
    positions: new THREE.BufferAttribute(new Float32Array(particleCount * 3), 3),
    colors: new THREE.BufferAttribute(new Float32Array(particleCount * 3), 3),
    sizes: new THREE.BufferAttribute(new Float32Array(particleCount), 1),
  };
  for (const attr of Object.values(particles)) attr.setUsage(THREE.DynamicDrawUsage);
  pointGeometry.setAttribute("position", particles.positions);
  pointGeometry.setAttribute("aColor", particles.colors);
  pointGeometry.setAttribute("aSize", particles.sizes);
  const pointMaterial = new THREE.ShaderMaterial({
    vertexShader: POINT_VERTEX, fragmentShader: POINT_FRAGMENT,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(pointGeometry, pointMaterial);
  const all: THREE.Object3D[] = [flare, beamHalo, beamCore, column, floor, points];
  for (const object of all) {
    object.visible = false;
    object.renderOrder = 11;
    object.frustumCulled = false;
    scene.add(object);
  }
  return {
    flare, beamCore, beamHalo, column, floor, points, particles, all,
    hideAll() {
      for (const object of all) object.visible = false;
    },
    dispose() {
      scene.remove(...all);
      for (const mesh of [flare, beamCore, beamHalo, column, floor]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      pointGeometry.dispose();
      pointMaterial.dispose();
    },
  };
}
/** Sets a glow mesh's color and opacity, and hides it when it would add nothing. */
export function setGlow(mesh: THREE.Mesh<THREE.BufferGeometry, GlowMaterial>, color: THREE.Color, opacity: number): void {
  mesh.visible = opacity > 0.001;
  mesh.material.uniforms.uColor.value.copy(color);
  mesh.material.uniforms.uOpacity.value = opacity;
}
