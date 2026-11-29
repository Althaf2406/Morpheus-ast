import type { CSSProperties } from "react";
import "../../design/controls.css";
import { FONT_LABEL, FONT_MONO } from "../../design/fonts.ts";
// --- Styles ---
const BAR: CSSProperties = {
  position: "absolute", bottom: 16, right: 16, display: "flex", gap: 8, zIndex: 5,
  fontFamily: FONT_MONO,
};
const INLINE_BAR: CSSProperties = { display: "flex", flexWrap: "wrap", gap: 8, fontFamily: FONT_MONO };
const BUTTON: CSSProperties = {
  background: "var(--is-board)", color: "var(--is-label)", border: "1px solid var(--is-rail)",
  fontFamily: FONT_LABEL, fontWeight: 700, fontSize: 14, textTransform: "uppercase",
  letterSpacing: "0.08em",
};
// --- Component ---
interface Props {
  readonly isLoaded: boolean;
  readonly onOpen: () => void;
  readonly onBack: () => void;
  /** Flow in the parent instead of floating over the scene (used by the 2D fallback). */
  readonly inline?: boolean;
}
/** "Load your code" always; "Back to sample repository" only while a loaded repository is active. */
export function LoadControls({ isLoaded, onOpen, onBack, inline = false }: Props) {
  return (
    <div
      role="toolbar"
      aria-label="Repository controls"
      data-tour="load-controls"
      className={inline ? undefined : "load-controls"}
      style={inline ? INLINE_BAR : BAR}
    >
      {isLoaded && <button type="button" className="is-control" style={BUTTON} onClick={onBack}>Back to sample repository</button>}
      <button type="button" className="is-control" style={BUTTON} onClick={onOpen}>Load your code</button>
    </div>
  );
}
