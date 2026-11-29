import { PALETTE, tokensStyle } from "../design/tokens.ts";
import { MILESTONE_ORDER, type TrackerState } from "./milestoneTracker.ts";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const CLI_COMMAND = "pnpm morpheus scan owner/repo — see README";
const STAGE_TEXT: Readonly<Record<string, string>> = {
  "script-loaded": "Loading application script",
  "engine-ready": "Starting analysis engine",
  "sample-analyzed": "Analyzing sample repository",
  "scene-ready": "Raising the dungeon",
};
const INITIAL: TrackerState = { kind: "progress", reached: 0, next: "script-loaded" };

export function LoadingScreen({ state = INITIAL }: { readonly state?: TrackerState }) {
  if (state.kind === "done") return null;
  const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY).matches;
  const textClass = reducedMotion ? "hud-loading__text" : "hud-loading__text hud-loading__text--pulse";
  const reached = state.kind === "progress" || state.kind === "stalled" ? state.reached : 0;
  const pending = state.kind === "progress" ? state.next : state.kind === "stalled" ? state.stalledOn : null;
  return (
    <div className="hud-loading" style={{ ...tokensStyle, flexDirection: "column", gap: 12 }} role="status" aria-live="polite">
      <p className={textClass}>Summoning the dungeon...</p>
      {pending !== null && (
        <>
          <div style={{ width: 220, height: 4, background: PALETTE.iron }} role="progressbar" aria-valuemin={0} aria-valuemax={MILESTONE_ORDER.length} aria-valuenow={reached}>
            <div style={{ width: `${(reached / MILESTONE_ORDER.length) * 100}%`, height: "100%", background: PALETTE.emberGlow }} />
          </div>
          <p className="hud-hint">{STAGE_TEXT[pending]}</p>
        </>
      )}
      {state.kind === "stalled" && (
        <>
          <p className="hud-hint">Stalled at: {STAGE_TEXT[state.stalledOn]}</p>
          <button type="button" className="iw-btn-primary" onClick={() => window.location.reload()}>Reload</button>
        </>
      )}
      {state.kind === "failed" && (
        <>
          <p className="hud-hint">{state.message}</p>
          <p className="hud-hint">Run without a browser: <code>{CLI_COMMAND}</code></p>
        </>
      )}
    </div>
  );
}
