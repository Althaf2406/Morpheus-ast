import type { CSSProperties } from "react";
import { FONT_LABEL } from "../design/fonts.ts";
import "../design/controls.css";

// --- Styles ---
const BUTTON: CSSProperties = {
  boxSizing: "border-box", width: 44, height: 44, padding: 0, fontFamily: FONT_LABEL, fontWeight: 700,
  fontSize: 16, color: "var(--is-caution)", background: "var(--is-board)",
  border: "1px solid var(--is-caution)", borderRadius: 0, cursor: "pointer",
};

// --- Component ---
interface Props {
  readonly onReplay: () => void;
}

/** "?" button that restarts the tour from step 1. */
export function ReplayButton({ onReplay }: Props) {
  return (
    <button type="button" aria-label="Replay tour" className="is-control" style={BUTTON} onClick={onReplay}>?</button>
  );
}
