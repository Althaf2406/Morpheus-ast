import type { CSSProperties } from "react";
import "../../design/controls.css";
import { FONT_LABEL, FONT_MONO } from "../../design/fonts.ts";

// --- Styles (Grid Control Room: steel plate, square corners, tokens only) ---

/** Shared class: 44px target, square corners, --is-caution focus ring. */
export const CONTROL_CLASS = "is-control";

export const BACKDROP: CSSProperties = {
  position: "fixed", inset: 0, zIndex: 100,
  background: "color-mix(in srgb, var(--is-night) 80%, transparent)",
  display: "flex", alignItems: "center", justifyContent: "center",
};

export const DIALOG: CSSProperties = {
  width: "min(560px, 92vw)", maxHeight: "86vh", overflowY: "auto",
  fontFamily: FONT_MONO, color: "var(--is-label)",
};

export const TITLE: CSSProperties = {
  fontFamily: FONT_LABEL, fontWeight: 700, fontSize: 16, textTransform: "uppercase",
  letterSpacing: "0.08em", color: "var(--is-label)", margin: "0 0 10px",
};

export const LABEL: CSSProperties = {
  display: "block", fontFamily: FONT_LABEL, fontWeight: 600, fontSize: 12,
  color: "var(--is-muted)", textTransform: "uppercase", letterSpacing: "0.08em",
  margin: "10px 0 4px",
};

export const FIELD: CSSProperties = {
  width: "100%", boxSizing: "border-box", background: "var(--is-night)", color: "var(--is-label)",
  border: "1px solid var(--is-rail)", borderRadius: 0, padding: "6px 8px", cursor: "text",
  fontFamily: FONT_MONO, fontSize: 14, fontVariantNumeric: "tabular-nums",
};

export const TABLIST: CSSProperties = {
  display: "flex", gap: 4, borderBottom: "1px solid var(--is-rail)", marginBottom: 6,
};

export function tabStyle(selected: boolean): CSSProperties {
  return {
    background: "transparent", cursor: "pointer", fontFamily: FONT_LABEL, fontWeight: 600,
    fontSize: 14, textTransform: "uppercase", letterSpacing: "0.08em",
    padding: "0 12px", border: "none", borderRadius: 0,
    color: selected ? "var(--is-caution)" : "var(--is-muted)",
    borderBottom: selected ? "2px solid var(--is-caution)" : "2px solid transparent",
  };
}

export function buttonStyle(disabled: boolean): CSSProperties {
  return {
    marginTop: 12, fontFamily: FONT_LABEL, fontWeight: 700, fontSize: 16,
    textTransform: "uppercase", letterSpacing: "0.08em",
    background: "var(--is-board)", color: disabled ? "var(--is-muted)" : "var(--is-safe)",
    border: `2px solid ${disabled ? "var(--is-rail)" : "var(--is-safe)"}`, borderRadius: 0,
    cursor: disabled ? "not-allowed" : "pointer",
  };
}

export const STATUS: CSSProperties = { fontSize: 12, color: "var(--is-muted)", marginTop: 8 };

export const ERROR: CSSProperties = {
  marginTop: 10, fontSize: 14, color: "var(--is-label)",
  border: "1px solid var(--is-danger)", borderLeftWidth: 4, padding: "6px 8px",
};

export const ROW: CSSProperties = { fontSize: 14, margin: "4px 0", fontVariantNumeric: "tabular-nums" };

export const MUTED: CSSProperties = { color: "var(--is-muted)" };

/** Plex Mono readout value. */
export const READOUT: CSSProperties = { color: "var(--is-phosphor)", fontFamily: FONT_MONO };
