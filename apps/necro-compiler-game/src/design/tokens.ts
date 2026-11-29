import type { CSSProperties } from "react";

// --- Design_Tokens: the single source of colors, type sizes, spacing, and radius ---
export const PALETTE = {
  void: "#07050a",
  crypt: "#120c10",
  iron: "#2a2226",
  ironEdge: "#5a4a3f",
  bone: "#e8dcc4",
  parchment: "#d9c7a1",
  ember: "#ff6a2b",
  emberGlow: "#ffb347",
  blood: "#b3202c",
  ectoplasm: "#7dffb2",
  spectral: "#9b7bff",
} as const;

export type PaletteName = keyof typeof PALETTE;
// --- Room_Tint_Map colors, one per Dominant_Finding (sickly green, cold blue and dark stone are derived) ---
export const ROOM_TINTS = {
  uncaught: PALETTE.blood,
  "unused-var": "#5f8f2a",
  "loose-eq": PALETTE.spectral,
  "empty-catch": "#4fb3d9",
  var: PALETTE.parchment,
  none: "#241d22",
} as const;
export type RoomTintName = keyof typeof ROOM_TINTS;
// --- Scene colors: monster glows, corridor lines, and the loading bar ---
export const MONSTER_COLORS = {
  POLTERGEIST_DEMON: "#ff4a1c",
  POLTERGEIST_DEMON_BOSS: "#ff1f0a",
  ZOMBIE_VARIABLE: "#5f8f2a",
  SHADOW_LINT_GHOST: "#7a6cff",
  MIMIC: "#d9a441",
  SILENT_WRAITH: "#3fd6c8",
  HOISTED_REVENANT: "#c2c7d0",
} as const;
export const CORRIDOR_COLORS = { normal: "#4a3728", curse: "#9b2cad" } as const;

export const TYPE_SCALE = [12, 14, 15, 18, 24, 32] as const;
export const SPACING_SCALE = [4, 8, 12, 16, 24, 32] as const;
export const MAX_RADIUS_PX = 2;

// --- Font stacks (no colors or sizes) ---
export const FONTS = {
  title: 'Cinzel, "Iowan Old Style", Georgia, serif',
  body: '"Iowan Old Style", Georgia, serif',
  mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
} as const;

const kebab = (name: string): string => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** Every `--iw-*` custom property, generated from the definitions above. */
export const CSS_VARS: Readonly<Record<string, string>> = Object.freeze({
  ...Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [`--iw-${kebab(k)}`, v])),
  ...Object.fromEntries(Object.entries(ROOM_TINTS).map(([k, v]) => [`--iw-tint-${k}`, v])),
  ...Object.fromEntries(TYPE_SCALE.map((n) => [`--iw-size-${n}`, `${n}px`])),
  ...Object.fromEntries(SPACING_SCALE.map((n) => [`--iw-space-${n}`, `${n}px`])),
  "--iw-radius-max": `${MAX_RADIUS_PX}px`,
  "--iw-font-title": FONTS.title,
  "--iw-font-body": FONTS.body,
  "--iw-mono": FONTS.mono,
  "--iw-blood-text": "color-mix(in srgb, var(--iw-blood) 45%, var(--iw-bone))",
});

/** Style object that puts every token on a root element. */
export const tokensStyle = { ...CSS_VARS } as CSSProperties;
