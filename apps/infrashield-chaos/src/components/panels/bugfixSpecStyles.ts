import type React from "react";
import { FONT_LABEL, FONT_MONO } from "../../design/fonts.ts";
// --- Style constants ---
export const CARD: React.CSSProperties = {
  padding:    "4px 0",
  fontFamily: FONT_MONO,
};
export const HEADER: React.CSSProperties = {
  fontFamily:    FONT_LABEL,
  fontWeight:    600,
  fontSize:      12,
  color:         "var(--is-muted)",
  textTransform: "uppercase",
  letterSpacing: "0.08em",
  marginBottom:  4,
};
const BTN_BASE: React.CSSProperties = {
  boxSizing:     "border-box",
  width:         "100%",
  minHeight:     44,
  padding:       "0 16px",
  fontFamily:    FONT_LABEL,
  fontSize:      16,
  fontWeight:    700,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  borderRadius:  0,
  border:        "2px solid var(--is-caution)",
  cursor:        "pointer",
};
export const BTN_ACTIVE: React.CSSProperties = {
  ...BTN_BASE,
  background: "var(--is-board)",
  color:      "var(--is-caution)",
};
export const BTN_DISABLED: React.CSSProperties = {
  ...BTN_BASE,
  background: "var(--is-board)",
  color:      "var(--is-muted)",
  border:     "2px solid var(--is-rail)",
  cursor:     "not-allowed",
};
export const OUTPUT_BOX: React.CSSProperties = {
  background:   "var(--is-night)",
  border:       "1px solid var(--is-rail)",
  borderRadius: 0,
  padding:      "8px 10px",
  fontSize:     12,
  color:        "var(--is-label)",
  whiteSpace:   "pre",
  overflowX:    "auto",
  maxHeight:    220,
  overflowY:    "auto",
  lineHeight:   1.5,
  marginTop:    8,
};
export const COPY_BTN: React.CSSProperties = {
  boxSizing:     "border-box",
  minWidth:      44,
  minHeight:     44,
  marginTop:     6,
  padding:       "0 16px",
  fontFamily:    FONT_LABEL,
  fontWeight:    600,
  fontSize:      14,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color:         "var(--is-label)",
  background:    "var(--is-board)",
  border:        "1px solid var(--is-rail)",
  borderRadius:  0,
  cursor:        "pointer",
};
/** Message plate: label text on steel with a danger rule (danger is never small text). */
export const ERROR_BOX: React.CSSProperties = {
  marginTop:       8,
  padding:         "6px 10px",
  fontSize:        12,
  color:           "var(--is-label)",
  border:          "1px solid var(--is-danger)",
  borderLeftWidth: 6,
  lineHeight:      1.4,
};
export const DIM: React.CSSProperties = { fontSize: 12, color: "var(--is-muted)" };
