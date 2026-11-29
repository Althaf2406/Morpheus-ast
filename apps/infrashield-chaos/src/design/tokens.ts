// --- Design_Tokens: the single source of color, type, and radius values ---

export const PALETTE = {
  night: "#0b0d0c",
  board: "#15181a",
  rail: "#2b3133",
  label: "#e9e4d4",
  muted: "#9a9a8c",
  sodium: "#ffa83a",
  safe: "#2fbf71",
  caution: "#ffd21f",
  danger: "#e5242b",
  info: "#3b82c4",
  phosphor: "#9cff8a",
} as const;

export type PaletteKey = keyof typeof PALETTE;

export const TYPE_SCALE = [11, 12, 14, 16, 22, 32, 56] as const;
export const PANEL_RADIUS_PX = 0;
export const MAX_RADIUS_PX = 2;
export const LARGE_TEXT_PX = 22;

// --- CSS custom properties generated from the palette ---

export const CSS_VARS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(PALETTE).map(([key, value]) => [`--is-${key}`, value]),
);

/** Applies CSS_VARS to the given style declaration; called once from App.tsx on mount. */
export function applyCssVars(root: CSSStyleDeclaration): void {
  for (const [name, value] of Object.entries(CSS_VARS)) root.setProperty(name, value);
}
