import type { SREDashboardData } from "../../adapter.ts";
import { patchLabel } from "./patchLabel";
import { PatchSplices } from "./PatchSplices.tsx";
import { codeLength } from "./spliceGroups.ts";
import { useRevealCount } from "./useRevealCount.ts";
import { FONT_MONO } from "../../design/fonts.ts";
// --- Types ---

interface Props {
  readonly lastPatch: SREDashboardData["lastPatch"];
}

// --- Styles ---

const CARD: React.CSSProperties = {
  padding:    "4px 0",
  fontFamily: FONT_MONO,
};

const HEADER: React.CSSProperties = {
  fontSize:      "0.65rem",
  color:         "var(--is-muted)",
  textTransform: "uppercase",
  letterSpacing: "0.08em",
  marginBottom:  8,
};

const DIM: React.CSSProperties = { color: "var(--is-muted)", fontSize: "0.72rem" };
const BADGE: React.CSSProperties = {
  display:       "inline-block",
  fontSize:      "0.62rem",
  fontWeight:    600,
  letterSpacing: "0.05em",
  borderRadius: 0,
  padding:       "2px 6px",
  marginBottom:  8,
};
const BADGE_DETERMINISTIC: React.CSSProperties = {
  ...BADGE,
  color:      "var(--is-label)",
  border:     "1px solid var(--is-safe)",
  background: "var(--is-board)",
};
const BADGE_AI: React.CSSProperties = {
  ...BADGE,
  color:      "var(--is-label)",
  border:     "1px solid var(--is-caution)",
  background: "var(--is-board)",
};

/** Keeps the code detail from pushing the annunciator and alarm log off the rack. */
const SPLICES: React.CSSProperties = { maxHeight: 96, overflowY: "auto" };
// --- Component ---
export function AIPatchCard({ lastPatch }: Props) {
  const splices = lastPatch?.suggestedSplices ?? [];
  const total = codeLength(splices);
  const revealed = useRevealCount(total, lastPatch?.mutationId ?? "");
  if (lastPatch === null) {
    return (
      <div style={CARD}>
        <div style={HEADER}>AI Patch</div>
        <div style={DIM}>Inject a fault to plan a deterministic patch.</div>
      </div>
    );
  }
  const confidencePct = Math.round(lastPatch.confidence * 100);
  const label = patchLabel(lastPatch);
  return (
    <div style={CARD}>
      <div style={HEADER}>AI Patch</div>
      <div style={label.isDeterministic ? BADGE_DETERMINISTIC : BADGE_AI}>{label.text}</div>
      <div style={{ fontSize: "0.72rem", color: "var(--is-label)", lineHeight: 1.4 }}>{lastPatch.rationale}</div>
      <div style={SPLICES}><PatchSplices splices={lastPatch.suggestedSplices} revealed={revealed} /></div>
      <div style={{ marginTop: 8, fontSize: "0.72rem" }}>
        <span style={{ color: "var(--is-muted)" }}>Confidence: </span>
        <span style={{ color: confidencePct >= 80 ? "var(--is-safe)" : "var(--is-sodium)", fontWeight: 600 }}>
          {confidencePct}%
        </span>
      </div>
    </div>
  );
}
