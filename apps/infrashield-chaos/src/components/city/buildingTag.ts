import type { CityNode } from "../../adapter.ts";
import { FONT_LABEL, FONT_MONO } from "../../design/fonts.ts";

// --- Text ---
export interface BuildingTagText {
  readonly nameText: string;
  readonly locationText: string;
  readonly complexityText: string;
}

/** Signage strings for a building: function name, file location, and complexity value. */
export function buildingTagText(node: Pick<CityNode, "name" | "filePath" | "complexity">): BuildingTagText {
  return {
    nameText: node.name,
    locationText: node.filePath,
    complexityText: String(node.complexity),
  };
}

// --- Signage style (ID_Tag: caution on night; Barlow Condensed name, Plex Mono details) ---
export const buildingTagStyle = {
  padding: "4px 8px",
  background: "var(--is-night)",
  border: "1px solid var(--is-caution)",
  borderRadius: 0,
  color: "var(--is-caution)",
  fontFamily: FONT_MONO,
  fontSize: 12,
  lineHeight: 1.4,
  pointerEvents: "none",
} as const;

export const buildingTagNameStyle = {
  fontFamily: FONT_LABEL,
  fontWeight: 700,
  fontSize: 14,
  textTransform: "uppercase",
  letterSpacing: "0.04em",
} as const;
