// --- Vertical bob: pure mirror of the monster vertex shader float ---

/** Effective bob amplitude; zero while Reduced_Motion is active. */
export function bobAmplitude(amplitude: number, reducedMotion: boolean): number {
  return reducedMotion ? 0 : amplitude;
}

/** Vertical offset at `time`, matching `sin(t * speed) * amp` in monster.vert.glsl. */
export function bobOffset(time: number, speed: number, amplitude: number, reducedMotion: boolean): number {
  if (reducedMotion) return 0;
  return Math.sin(time * speed) * amplitude;
}
