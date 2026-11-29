// --- Constants ---

/** Window cells per facade: up to 6 columns, and 40 floors (the tallest building is 14 units at a 0.35 floor pitch). */
export const WINDOW_COLS  = 6;
export const WINDOW_ROWS  = 40;
export const WINDOW_CELLS = WINDOW_COLS * WINDOW_ROWS;
/** World-space floor height and the target width of one window column. */
export const FLOOR_PITCH  = 0.35;
const COLUMN_PITCH        = 0.6;
const MIN_COLS            = 3;
/** Share of windows that are lit; the rest stay dark. */
export const LIT_RATIO    = 0.62;
/** Lit windows vary in brightness between these shares of full glow. */
const MIN_BRIGHTNESS      = 0.65;

const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME  = 0x01000193;

// --- Seeded pseudo-random source ---

/** 32-bit FNV-1a hash of the building id. */
function hashId(id: string): number {
  let h = FNV_OFFSET;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), FNV_PRIME);
  return h >>> 0;
}

/** mulberry32: returns a generator of floats in [0, 1) from a 32-bit seed. */
function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- Window lighting ---
/** Window columns per face for a building of this width: 3 to 6. */
export function windowColumns(width: number): number {
  const cols = Math.round((Number.isFinite(width) ? width : 0) / COLUMN_PITCH);
  return Math.min(Math.max(cols, MIN_COLS), WINDOW_COLS);
}
/** Glow per window cell: 0 for a dark window, else MIN_BRIGHTNESS..1. Identical for the same id and count. */
export function windowLevels(buildingId: string, cellCount: number): readonly number[] {
  const count = Math.max(0, Math.floor(Number.isFinite(cellCount) ? cellCount : 0));
  const next  = seededRandom(hashId(buildingId));
  return Array.from({ length: count }, () => {
    const lit = next() < LIT_RATIO;
    const variation = next();
    return lit ? MIN_BRIGHTNESS + (1 - MIN_BRIGHTNESS) * variation : 0;
  });
}
/** Lit/dark flag per window cell; identical for the same id and count on every call. */
export function windowCells(buildingId: string, cellCount: number): readonly boolean[] {
  return windowLevels(buildingId, cellCount).map((level) => level > 0);
}
