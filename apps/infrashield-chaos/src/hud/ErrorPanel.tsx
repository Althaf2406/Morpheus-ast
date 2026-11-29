import type { CSSProperties } from "react";
import { CLI_COMMAND } from "../components/city/FallbackView.tsx";
import { FONT_LABEL, FONT_MONO } from "../design/fonts.ts";
import "../design/controls.css";

// --- Styles ---
const SCREEN: CSSProperties = {
  display:        "flex",
  alignItems:     "center",
  justifyContent: "center",
  width:          "100vw",
  height:         "100vh",
  background:     "var(--is-night)",
  fontFamily:     FONT_MONO,
};

const PANEL: CSSProperties = {
  maxWidth:     480,
  padding:      "16px 20px",
  background:   "var(--is-board)",
  border:       "1px solid var(--is-rail)",
  borderLeft:   "6px solid var(--is-danger)",
  borderRadius: 0,
  color:        "var(--is-label)",
};

const TITLE: CSSProperties = {
  fontFamily:    FONT_LABEL,
  fontWeight:    700,
  fontSize:      16,
  color:         "var(--is-caution)",
  textTransform: "uppercase",
  letterSpacing: "0.08em",
  marginBottom:  8,
};

const MESSAGE: CSSProperties = {
  fontSize:     14,
  color:        "var(--is-label)",
  lineHeight:   1.5,
  marginBottom: 14,
  wordBreak:    "break-word",
};

const RETRY_BTN: CSSProperties = {
  boxSizing:     "border-box",
  minWidth:      44,
  minHeight:     44,
  padding:       "0 16px",
  fontFamily:    FONT_LABEL,
  fontSize:      16,
  fontWeight:    700,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color:         "var(--is-caution)",
  background:    "var(--is-board)",
  border:        "1px solid var(--is-caution)",
  borderRadius:  0,
  cursor:        "pointer",
};

// --- Component ---
interface Props {
  readonly message: string;
  readonly onRetry: () => void;
}

export function ErrorPanel({ message, onRetry }: Props) {
  return (
    <div style={SCREEN}>
      <div style={PANEL} role="alert">
        <div style={TITLE}>Engine failed to load</div>
        <div style={MESSAGE}>{message}</div>
        <div style={MESSAGE}>Run without a browser: <code>{CLI_COMMAND}</code></div>
        <button className="is-control" style={RETRY_BTN} onClick={onRetry}>
          Retry
        </button>
      </div>
    </div>
  );
}
