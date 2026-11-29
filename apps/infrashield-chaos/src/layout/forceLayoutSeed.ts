// --- Constants ---

const SEPARATION_EPSILON = 0.01;

// --- Types ---

export interface Field {
  readonly x: Float64Array;
  readonly z: Float64Array;
  readonly r: Float64Array;
}

// --- Helpers ---

/**
 * Deterministic shelf packing, largest footprints first, sized from the total footprint area.
 * Seeds the solver with a non-overlapping, compact arrangement centred on the origin.
 */
export function seedShelves(field: Field): void {
  const n = field.r.length;
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => field.r[b] - field.r[a] || a - b);
  let totalArea = 0;
  for (let i = 0; i < n; i++) totalArea += 4 * field.r[i] * field.r[i];
  const rowWidth = Math.sqrt(totalArea);

  let cursorX = 0;
  let rowZ = 0;
  let rowHeight = 0;
  for (const i of order) {
    const size = 2 * field.r[i];
    if (cursorX > 0 && cursorX + size > rowWidth) {
      rowZ += rowHeight;
      cursorX = 0;
      rowHeight = 0;
    }
    field.x[i] = cursorX + field.r[i];
    field.z[i] = rowZ + field.r[i];
    cursorX += size;
    rowHeight = Math.max(rowHeight, size);
  }

  let sumX = 0;
  let sumZ = 0;
  for (let i = 0; i < n; i++) {
    sumX += field.x[i];
    sumZ += field.z[i];
  }
  for (let i = 0; i < n; i++) {
    field.x[i] -= sumX / n;
    field.z[i] -= sumZ / n;
  }
}

/** Pushes every overlapping pair apart; returns true when any pair overlapped. */
export function separatePass(field: Field): boolean {
  const { x, z, r } = field;
  const n = r.length;
  let anyOverlap = false;
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      const dx = x[a] - x[b];
      const dz = z[a] - z[b];
      const minSep = r[a] + r[b];
      if (Math.abs(dx) >= minSep || Math.abs(dz) >= minSep) continue;
      const dist = Math.hypot(dx, dz);
      if (dist >= minSep) continue;
      anyOverlap = true;
      const push = (minSep - dist) / 2 + SEPARATION_EPSILON;
      const ux = dist < 0.0001 ? 1 : dx / dist;
      const uz = dist < 0.0001 ? 0 : dz / dist;
      x[a] += ux * push;
      z[a] += uz * push;
      x[b] -= ux * push;
      z[b] -= uz * push;
    }
  }
  return anyOverlap;
}
