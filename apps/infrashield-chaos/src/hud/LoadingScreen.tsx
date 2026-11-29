import type { CSSProperties } from "react";
import { MILESTONE_ORDER, type TrackerState } from "./milestoneTracker.ts";
// --- Styles ---
const SCREEN: CSSProperties = {
  display:        "flex",
  flexDirection:  "column",
  alignItems:     "center",
  justifyContent: "center",
  gap:            12,
  width:          "100vw",
  height:         "100vh",
  background:     "#010409",
  color:          "#00e5ff",
  fontFamily:     "monospace",
};
const MESSAGE: CSSProperties = {
  fontSize:      "0.9rem",
  letterSpacing: "0.08em",
};
const HINT: CSSProperties = { fontSize: "0.72rem", color: "#8b949e" };
const INDICATOR_BASE: CSSProperties = {
  width:        10,
  height:       10,
  borderRadius: "50%",
  background:   "#ffaa00",
};
const BAR_TRACK: CSSProperties = { width: 220, height: 4, background: "#1b2330" };
const BUTTON: CSSProperties = {
  background: "transparent", color: "#00e5ff", border: "1px solid #00e5ff",
  padding: "6px 12px", fontFamily: "monospace", cursor: "pointer",
};
// --- Animation ---
const PULSE_KEYFRAMES =
  "@keyframes infrashield-loading-pulse { 0%, 100% { opacity: 0.3; } 50% { opacity: 1; } }";
const CLI_COMMAND = "pnpm morpheus scan owner/repo — see README";
const STAGE_TEXT: Readonly<Record<string, string>> = {
  "script-loaded": "Loading application script",
  "engine-ready": "Starting analysis engine",
  "sample-analyzed": "Parsing sample repository",
  "scene-ready": "Rendering city",
};
function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
const INITIAL: TrackerState = { kind: "progress", reached: 0, next: "script-loaded" };
// --- Component ---
export function LoadingScreen({ state = INITIAL }: { readonly state?: TrackerState }) {
  if (state.kind === "done") return null;
  const reducedMotion = prefersReducedMotion();
  const indicator: CSSProperties = reducedMotion
    ? INDICATOR_BASE
    : { ...INDICATOR_BASE, animation: "infrashield-loading-pulse 1.2s ease-in-out infinite" };
  const reached = state.kind === "progress" || state.kind === "stalled" ? state.reached : 0;
  const pending = state.kind === "progress" ? state.next : state.kind === "stalled" ? state.stalledOn : null;
  return (
    <div style={SCREEN} role="status" aria-live="polite">
      {!reducedMotion && <style>{PULSE_KEYFRAMES}</style>}
      <div style={indicator} aria-hidden="true" />
      <div style={MESSAGE}>Loading topology graph...</div>
      {pending !== null && (
        <>
          <div style={BAR_TRACK} role="progressbar" aria-valuemin={0} aria-valuemax={MILESTONE_ORDER.length} aria-valuenow={reached}>
            <div style={{ width: `${(reached / MILESTONE_ORDER.length) * 100}%`, height: "100%", background: "#00e5ff" }} />
          </div>
          <div style={HINT}>{STAGE_TEXT[pending]}</div>
        </>
      )}
      {state.kind === "stalled" && (
        <>
          <div style={HINT}>Stalled at: {STAGE_TEXT[state.stalledOn]}</div>
          <button type="button" style={BUTTON} onClick={() => window.location.reload()}>Reload</button>
        </>
      )}
      {state.kind === "failed" && (
        <>
          <div style={HINT}>{state.message}</div>
          <div style={HINT}>Run without a browser: <code>{CLI_COMMAND}</code></div>
        </>
      )}
    </div>
  );
}
