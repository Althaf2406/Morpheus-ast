import type * as THREE from "three";
// --- Shader injection ---

export function injectShader(
  material: THREE.Material,
  uniforms: Record<string, THREE.IUniform>,
  cacheKey: string,
  chunks: { vDecl: string; vBody: string; fDecl: string; fBody: string; fAnchor: string },
): void {
  material.customProgramCacheKey = () => cacheKey;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", `${chunks.vDecl}\nvoid main() {`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${chunks.vBody}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", `${chunks.fDecl}\nvoid main() {`)
      .replace(chunks.fAnchor, `${chunks.fAnchor}\n${chunks.fBody}`);
  };
}

