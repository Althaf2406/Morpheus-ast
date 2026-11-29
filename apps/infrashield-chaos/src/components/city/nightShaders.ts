import { FLOOR_PITCH, WINDOW_CELLS, WINDOW_COLS, WINDOW_ROWS } from "./windowGrid.ts";
// --- Constants ---
/** Distance between ground road-marking lines, and the dash length along them. */
export const MARKING_PITCH = 6;
/** Share of a window cell the lit pane fills, per axis; the rest is dark mullion. */
const PANE_SHARE = 0.6;
const PANE_LO = ((1 - PANE_SHARE) / 2).toFixed(2);
const PANE_HI = ((1 + PANE_SHARE) / 2).toFixed(2);
/** World-space width of the border band left visible on a roof slab. */
export const ROOF_BORDER = 0.1;
// --- Building facade: fine emissive window grid with per-building state ---
export const FACADE_VERTEX_DECL = /* glsl */ `
attribute float aIndex;
attribute vec3 aDims;
attribute float aState;
varying vec3 vLocal;
varying vec3 vFaceN;
varying float vIdx;
varying vec3 vDims;
varying float vState;
`;
export const FACADE_VERTEX_BODY = /* glsl */ `
vLocal = position;
vFaceN = normal;
vIdx   = aIndex;
vDims  = aDims;
vState = aState;
`;
/** aState: 0 healthy sodium, 1 affected caution, 2 target dark. aDims: width, height, columns per face. */
export const FACADE_FRAGMENT_DECL = /* glsl */ `
uniform sampler2D uCells;
uniform vec3 uLight;
uniform vec3 uAffected;
uniform float uCount;
varying vec3 vLocal;
varying vec3 vFaceN;
varying float vIdx;
varying vec3 vDims;
varying float vState;
`;
export const FACADE_FRAGMENT_BODY = /* glsl */ `
float sideFace = step(abs(vFaceN.y), 0.5);
float faceU    = abs(vFaceN.x) > 0.5 ? vLocal.z : vLocal.x;
vec2 grid      = vec2((faceU + 0.5) * vDims.z, (vLocal.y + 0.5) * vDims.y / ${FLOOR_PITCH.toFixed(2)});
vec2 inCell    = fract(grid);
float pane     = step(${PANE_LO}, inCell.x) * step(inCell.x, ${PANE_HI}) * step(${PANE_LO}, inCell.y) * step(inCell.y, ${PANE_HI});
float col      = min(floor(grid.x), vDims.z - 1.0);
float cellIdx  = mod(floor(grid.y), ${WINDOW_ROWS}.0) * ${WINDOW_COLS}.0 + col;
vec2 cellUv    = vec2((cellIdx + 0.5) / ${WINDOW_CELLS}.0, (vIdx + 0.5) / uCount);
vec3 tint      = vState < 0.5 ? uLight : (vState < 1.5 ? uAffected : vec3(0.0));
totalEmissiveRadiance += tint * texture2D(uCells, cellUv).r * pane * sideFace;
`;
// --- Roof outline: a slab whose top face keeps only a thin border band ---
export const ROOF_VERTEX_DECL = /* glsl */ `
varying vec3 vRoofLocal;
varying vec3 vRoofN;
varying float vRoofInner;
`;
export const ROOF_VERTEX_BODY = /* glsl */ `
vRoofLocal = position;
vRoofN     = normal;
vRoofInner = 0.5 - ${ROOF_BORDER.toFixed(2)} / length(instanceMatrix[0].xyz);
`;
export const ROOF_FRAGMENT_DECL = /* glsl */ `
varying vec3 vRoofLocal;
varying vec3 vRoofN;
varying float vRoofInner;
`;
export const ROOF_FRAGMENT_BODY = /* glsl */ `
if (vRoofN.y > 0.5 && max(abs(vRoofLocal.x), abs(vRoofLocal.z)) < vRoofInner) discard;
`;
// --- Ground: faint dashed road markings in world space ---

export const GROUND_VERTEX_DECL = /* glsl */ `
varying vec2 vGroundXZ;
`;

export const GROUND_VERTEX_BODY = /* glsl */ `
vGroundXZ = (modelMatrix * vec4(position, 1.0)).xz;
`;

export const GROUND_FRAGMENT_DECL = /* glsl */ `
uniform vec3 uMarking;
varying vec2 vGroundXZ;
`;

export const GROUND_FRAGMENT_BODY = /* glsl */ `
vec2 cellPos  = vGroundXZ / ${MARKING_PITCH.toFixed(1)};
vec2 toLine   = abs(fract(cellPos + 0.5) - 0.5) * ${MARKING_PITCH.toFixed(1)};
float dashX   = step(0.5, fract(cellPos.y * 2.0));
float dashZ   = step(0.5, fract(cellPos.x * 2.0));
float marking = max(step(toLine.x, 0.06) * dashX, step(toLine.y, 0.06) * dashZ);
diffuseColor.rgb = mix(diffuseColor.rgb, uMarking, marking * 0.6);
`;
