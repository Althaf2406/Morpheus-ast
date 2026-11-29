import type { CSSProperties } from "react";
import type { FindingSeverity } from "../../../../../packages/morpheus-ast-core/src/contracts.js";
import { FONT_LABEL, FONT_MONO } from "../../design/fonts.ts";
// --- Colors come from the design tokens, as CSS custom properties ---
export const SEVERITY_COLOR: Readonly<Record<FindingSeverity, string>> = {
  CRITICAL: "var(--is-danger)", HIGH: "var(--is-danger)", MEDIUM: "var(--is-caution)",
  LOW: "var(--is-info)", INFO: "var(--is-rail)",
};
// --- Layout ---
export const ROOT: CSSProperties = {
  position: "fixed", inset: 0, zIndex: 40, boxSizing: "border-box", overflowY: "auto",
  display: "flex", justifyContent: "center", padding: 16, fontFamily: FONT_MONO,
  color: "var(--is-label)", background: "var(--is-night)",
};
/** Sizing only; the plate look (steel, rail border, square corners, screws) is the `is-panel` class. */
export const CARD: CSSProperties = { width: "100%", maxWidth: 720, alignSelf: "flex-start" };
export const BODY: CSSProperties = { padding: "16px 20px" };
export const TITLE: CSSProperties = {
  margin: "0 0 8px", fontFamily: FONT_LABEL, fontWeight: 700, fontSize: 22, letterSpacing: "0.08em",
  textTransform: "uppercase", color: "var(--is-label)",
};
export const BANNER: CSSProperties = {
  padding: "8px 12px", marginBottom: 12, border: "1px solid var(--is-caution)",
  borderLeftWidth: 6, color: "var(--is-caution)", borderRadius: 0,
};
export const BUTTON: CSSProperties = {
  background: "var(--is-night)", color: "var(--is-label)", border: "1px solid var(--is-caution)",
  borderRadius: 0, minHeight: 44, minWidth: 44, padding: "0 16px", fontFamily: FONT_LABEL,
  fontWeight: 600, fontSize: 14, letterSpacing: "0.08em", textTransform: "uppercase", cursor: "pointer",
};
export const ROW: CSSProperties = {
  display: "flex", flexWrap: "wrap", alignItems: "center", gap: "2px 8px", padding: "6px 0",
  borderBottom: "1px solid var(--is-rail)",
};
export const LIST_BOX: CSSProperties = { maxHeight: "40vh", overflowY: "auto", margin: "12px 0", paddingRight: 4 };
export const ACTIONS: CSSProperties = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, margin: "12px 0" };
export const CODE: CSSProperties = {
  padding: "4px 8px", background: "var(--is-night)", border: "1px solid var(--is-rail)", borderRadius: 0,
};
export const GROUP_HEAD: CSSProperties = {
  margin: "10px 0 2px", fontFamily: FONT_LABEL, fontWeight: 600, fontSize: 14,
  letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--is-muted)",
};
/** Severity tag: label text on board with a severity-colored border, never small colored text. */
export function badge(severity: FindingSeverity): CSSProperties {
  return {
    padding: "1px 6px", borderRadius: 0, fontSize: 11, fontWeight: 700, color: "var(--is-label)",
    background: "var(--is-board)", border: `1px solid ${SEVERITY_COLOR[severity]}`,
    borderLeftWidth: 6,
  };
}
