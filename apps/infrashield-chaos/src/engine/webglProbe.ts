export type ProbeResult = { readonly ok: true } | { readonly ok: false };

/** Tries a webgl2 then a webgl context; any null result or thrown error means no WebGL. */
export function probeWebGL(
  canvas: HTMLCanvasElement = document.createElement("canvas"),
): ProbeResult {
  try {
    const ctx = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    return ctx === null ? { ok: false } : { ok: true };
  } catch {
    return { ok: false };
  }
}
