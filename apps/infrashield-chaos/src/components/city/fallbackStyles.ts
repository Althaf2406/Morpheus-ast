import type { CSSProperties } from "react";
import type { FindingSeverity } from "../../../../../packages/morpheus-ast-core/src/contracts.js";
export const SEVERITY_COLOR: Readonly<Record<FindingSeverity, string>> = {
  CRITICAL: "#ff4444", HIGH: "#ff8c00", MEDIUM: "#ffaa00", LOW: "#58a6ff", INFO: "#8b949e",
};
export const ROOT: CSSProperties = {
  position: "fixed", inset: 0, zIndex: 40, boxSizing: "border-box", overflowY: "auto",
  display: "flex", justifyContent: "center", padding: 16, fontFamily: "monospace",
  color: "#c9d1d9", background: "radial-gradient(circle at 50% 0%, #0d1b2a 0%, #010409 70%)",
};
export const CARD: CSSProperties = {
  width: "100%", maxWidth: 720, alignSelf: "flex-start", boxSizing: "border-box", padding: 20,
  background: "rgba(13, 17, 23, 0.92)", border: "1px solid #00e5ff", borderRadius: 8,
  boxShadow: "0 0 24px rgba(0, 229, 255, 0.15)",
};
export const TITLE: CSSProperties = {
  margin: "0 0 8px", fontSize: "1.1rem", letterSpacing: "0.08em", textTransform: "uppercase", color: "#00e5ff",
};
export const BANNER: CSSProperties = {
  padding: "8px 12px", marginBottom: 12, border: "1px solid #ffaa00", color: "#ffaa00", borderRadius: 4,
};
export const BUTTON: CSSProperties = {
  background: "transparent", color: "#00e5ff", border: "1px solid #00e5ff", borderRadius: 4,
  padding: "6px 12px", fontFamily: "monospace", fontSize: "0.8rem", cursor: "pointer",
};
export const ROW: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "2px 8px", padding: "6px 0", borderBottom: "1px solid #1b2330" };
export const LIST_BOX: CSSProperties = { maxHeight: "40vh", overflowY: "auto", margin: "12px 0", paddingRight: 4 };
export const ACTIONS: CSSProperties = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, margin: "12px 0" };
export const CODE: CSSProperties = { padding: "4px 8px", background: "#010409", border: "1px solid #30363d", borderRadius: 4 };
export const GROUP_HEAD: CSSProperties = { margin: "10px 0 2px", fontSize: "0.75rem", color: "#8b949e" };
export function badge(severity: FindingSeverity): CSSProperties {
  return {
    padding: "1px 6px", borderRadius: 3, fontSize: "0.7rem", fontWeight: 700, color: "#010409",
    background: SEVERITY_COLOR[severity],
  };
}
