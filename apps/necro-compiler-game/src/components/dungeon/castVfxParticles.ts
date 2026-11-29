import * as THREE from "three";
import type { ParticleBuffers } from "./castVfxMeshes.ts";
// --- Cast_VFX particles: positions and colors are a pure function of phase progress ---
export const BURST_COUNT = 72;
export const ECTO_COUNT = 72;
export const PARTICLE_COUNT = BURST_COUNT + ECTO_COUNT;
/** Share of the dissolve phase over which ectoplasm particles are released. */
const RELEASE_SPAN = 0.6;
/** Deterministic pseudo-random value in [0, 1) for particle `i`, channel `k`. */
function seed(i: number, k: number): number {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
}
interface Particle {
  readonly dir: THREE.Vector3;
  readonly speed: number;
  readonly release: number;
  readonly shade: number;
}
/** Unit direction on a sphere from two seeds. */
function sphereDir(i: number, k: number): THREE.Vector3 {
  const z = seed(i, k) * 2 - 1;
  const a = seed(i, k + 1) * Math.PI * 2;
  const r = Math.sqrt(1 - z * z);
  return new THREE.Vector3(r * Math.cos(a), z, r * Math.sin(a));
}
const PARTICLES: readonly Particle[] = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
  dir: sphereDir(i, 1),
  speed: 0.5 + seed(i, 3),
  release: seed(i, 4) * RELEASE_SPAN,
  shade: seed(i, 5),
}));
export interface ParticleFrame {
  readonly center: THREE.Vector3;
  readonly radius: number;
  /** Burst progress, 0..1. */
  readonly burst: number;
  /** Dissolve progress, 0..1. */
  readonly dissolve: number;
  readonly burstColor: THREE.Color;
  readonly burstHot: THREE.Color;
  readonly ectoColor: THREE.Color;
}
const scratch = new THREE.Vector3();
const color = new THREE.Color();
function write(buffers: ParticleBuffers, i: number, p: THREE.Vector3, c: THREE.Color, size: number): void {
  buffers.positions.setXYZ(i, p.x, p.y, p.z);
  buffers.colors.setXYZ(i, c.r, c.g, c.b);
  buffers.sizes.setX(i, size);
}
/** Writes every particle for one frame; returns true when any particle is visible. */
export function writeParticles(buffers: ParticleBuffers, frame: ParticleFrame): boolean {
  const { center, radius, burst, dissolve } = frame;
  let visible = false;
  // Burst: fast outward spray with a little gravity, fading as it spreads.
  const burstOn = burst > 0 && burst < 1;
  const travel = 1 - (1 - burst) ** 3;
  const burstFade = burstOn ? (1 - burst) ** 1.5 : 0;
  for (let i = 0; i < BURST_COUNT; i += 1) {
    const q = PARTICLES[i];
    scratch.copy(q.dir).multiplyScalar(radius * (0.8 + 3.4 * q.speed * travel)).add(center);
    scratch.y -= radius * 1.4 * burst * burst;
    color.copy(frame.burstColor).lerp(frame.burstHot, q.shade).multiplyScalar(burstFade * 1.8);
    write(buffers, i, scratch, color, burstOn ? radius * (0.16 + 0.14 * q.shade) : 0);
  }
  visible ||= burstOn;
  // Ectoplasm: released from the body over the dissolve, each rises and swirls, then fades.
  for (let j = 0; j < ECTO_COUNT; j += 1) {
    const i = BURST_COUNT + j;
    const q = PARTICLES[i];
    const u = (dissolve - q.release) / (1 - RELEASE_SPAN);
    const on = u > 0 && u < 1;
    const angle = u * 1.8 * (q.shade - 0.5);
    const spread = radius * 0.85 * (1 + 0.4 * u);
    scratch.set(
      q.dir.x * Math.cos(angle) - q.dir.z * Math.sin(angle),
      q.dir.y,
      q.dir.x * Math.sin(angle) + q.dir.z * Math.cos(angle),
    ).multiplyScalar(spread).add(center);
    scratch.y += radius * 3.2 * q.speed * u;
    const fade = on ? Math.sin(Math.PI * u) : 0;
    color.copy(frame.ectoColor).multiplyScalar(fade * 1.6);
    write(buffers, i, scratch, color, on ? radius * (0.18 + 0.14 * q.shade) : 0);
    visible ||= on;
  }
  buffers.positions.needsUpdate = true;
  buffers.colors.needsUpdate = true;
  buffers.sizes.needsUpdate = true;
  return visible;
}
