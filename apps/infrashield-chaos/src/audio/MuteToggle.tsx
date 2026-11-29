import type { CSSProperties } from "react";
import { FONT_LABEL } from "../design/fonts.ts";
import "../design/controls.css";

// --- Styles (same shape as the "?" ReplayButton) ---
const BUTTON: CSSProperties = {
  boxSizing: "border-box", width: 44, height: 44, padding: 0, fontFamily: FONT_LABEL, fontWeight: 700,
  fontSize: 16, color: "var(--is-label)", background: "var(--is-board)",
  border: "1px solid var(--is-rail)", borderRadius: 0, cursor: "pointer",
};
const MUTED: CSSProperties = { ...BUTTON, color: "var(--is-muted)", textDecoration: "line-through" };

// --- Component ---
interface Props {
  readonly muted: boolean;
  readonly onToggle: () => void;
}

/** Mute button placed beside the "?" button; state comes from useAudioEngine. */
export function MuteToggle({ muted, onToggle }: Props) {
  return (
    <button
      type="button"
      aria-pressed={muted}
      aria-label={muted ? "Unmute sound" : "Mute sound"}
      className="is-control"
      style={muted ? MUTED : BUTTON}
      onClick={onToggle}
    >
      ♪
    </button>
  );
}
