import type React from "react";
import { FONT_LABEL, FONT_MONO } from "../../design/fonts.ts";

// --- Palette references (values live in design/tokens.ts) ---
const BOARD = "var(--is-board)";
const NIGHT = "var(--is-night)";
const RAIL = "1px solid var(--is-rail)";
const LABEL = "var(--is-label)";
const MUTED = "var(--is-muted)";

// --- Dock and panel ---
export const DOCK: React.CSSProperties = {
  position: "absolute", top: "calc(var(--console-top) + var(--console-h) + var(--dock-gap))", left: 16, display: "flex", flexDirection: "column",
  alignItems: "flex-start", gap: 8, maxWidth: "calc(100vw - 352px)", fontFamily: FONT_MONO,
};
export const TOGGLE: React.CSSProperties = {
  display: "flex", alignItems: "center", gap: 12, fontFamily: FONT_LABEL, fontWeight: 700,
  fontSize: 14, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--is-caution)",
  background: BOARD, border: "1px solid var(--is-caution)", borderRadius: 0,
};
export const KBD: React.CSSProperties = { padding: "0 5px", border: RAIL, borderRadius: 0, color: MUTED };
export const PANEL: React.CSSProperties = {
  display: "flex", flexDirection: "column", gap: 10, width: 440, maxWidth: "100%",
  maxHeight: "calc(100vh - var(--console-top) - var(--console-h) - var(--dock-gap) - var(--links-bottom) - 56px - 44px)", overflow: "hidden", padding: "12px 14px",
  background: BOARD, border: RAIL, borderRadius: 0, color: LABEL,
};
export const HEAD: React.CSSProperties = { display: "flex", justifyContent: "space-between", alignItems: "center" };
export const TITLE: React.CSSProperties = {
  margin: 0, padding: "2px 8px", fontFamily: FONT_LABEL, fontWeight: 700, fontSize: 12,
  color: "var(--is-caution)", background: NIGHT, letterSpacing: "0.1em", textTransform: "uppercase",
};
export const CLOSE: React.CSSProperties = {
  padding: 0, fontFamily: FONT_MONO, fontSize: 16, color: MUTED, background: "transparent", border: RAIL, borderRadius: 0,
};

// --- Facts ---
export const FACTS: React.CSSProperties = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 16px", margin: 0, fontSize: 12 };
export const FACT: React.CSSProperties = { display: "flex", flexDirection: "column", minWidth: 0 };
export const FACT_NAME: React.CSSProperties = { fontFamily: FONT_LABEL, fontWeight: 600, fontSize: 11, color: MUTED, textTransform: "uppercase", letterSpacing: "0.08em" };
export const FACT_VALUE: React.CSSProperties = { margin: 0, color: LABEL, overflowWrap: "anywhere" };

// --- Verification badge: label text, status carried by the border ---
const BADGE: React.CSSProperties = { margin: 0, padding: "6px 10px", fontSize: 12, fontWeight: 600, borderRadius: 0, color: LABEL, background: BOARD };
export const BADGE_OK: React.CSSProperties = { ...BADGE, border: "1px solid var(--is-safe)" };
export const BADGE_BAD: React.CSSProperties = { ...BADGE, border: "1px solid var(--is-danger)" };

// --- Diff ---
export const DIFF_BOX: React.CSSProperties = { overflow: "auto", minHeight: 60, padding: 0, cursor: "default", background: NIGHT, border: RAIL, borderRadius: 0 };
export const DIFF_EMPTY: React.CSSProperties = { margin: 8, fontSize: 12, color: MUTED };
export const HUNK: React.CSSProperties = { width: "100%", borderCollapse: "collapse", fontSize: 11 };
export const HUNK_CAPTION: React.CSSProperties = { textAlign: "left", padding: "4px 8px", color: "var(--is-caution)" };
export const LINE_NO: React.CSSProperties = { width: "2.5em", padding: "0 6px", textAlign: "right", color: MUTED, userSelect: "none" };
export const LINE_SIGN: React.CSSProperties = { width: "1.5em", textAlign: "center" };
export const LINE_TEXT: React.CSSProperties = { paddingRight: 8, whiteSpace: "pre" };
export const ROW: Record<"context" | "removed" | "added" | "reindent", React.CSSProperties> = {
  context: { color: LABEL },
  removed: { color: LABEL, background: "color-mix(in srgb, var(--is-danger) 30%, var(--is-night))" },
  added: { color: LABEL, background: "color-mix(in srgb, var(--is-safe) 25%, var(--is-night))" },
  reindent: { color: MUTED },
};
export const REINDENT_MARK: React.CSSProperties = { fontSize: "0.9em", color: MUTED, userSelect: "none" };
export const DIFF_TOGGLE: React.CSSProperties = {
  display: "flex", alignItems: "center", gap: 6, minHeight: 44, padding: "4px 8px", fontSize: 11, color: MUTED, cursor: "pointer",
};
export const SR_ONLY: React.CSSProperties = {
  position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap",
};
