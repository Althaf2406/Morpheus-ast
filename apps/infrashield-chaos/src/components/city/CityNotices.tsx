import type { CSSProperties } from "react";
import type { CyberCityLayout } from "../../adapter.ts";
import { FONT_MONO } from "../../design/fonts.ts";

// --- Styles ---
const NOTICES: CSSProperties = {
  position: "absolute", top: 16, right: 16, display: "flex", flexDirection: "column", gap: 6,
  padding: "8px 12px", background: "var(--is-board)", border: "1px solid var(--is-rail)",
  borderRadius: 0, fontFamily: FONT_MONO, fontSize: 12, maxWidth: 320,
};

// --- Component ---
/** Plain messages for an otherwise empty-looking city (no findings, no call edges). */
export function CityNotices({ layout }: { readonly layout: CyberCityLayout }) {
  const healthy = layout.securityFindings.length === 0;
  const noEdges = layout.edges.length === 0;
  if (!healthy && !noEdges) return null;
  return (
    <div role="status" className="city-notices" style={NOTICES}>
      {healthy && <div style={{ color: "var(--is-safe)" }}>✓ No findings, city is healthy</div>}
      {noEdges && <div style={{ color: "var(--is-muted)" }}>No call edges were found between functions, so there are no roads.</div>}
    </div>
  );
}
