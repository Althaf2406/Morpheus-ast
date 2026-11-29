import { useCallback, useEffect, useState } from "react";
import { applyCssVars } from "./design/tokens.ts";
import { City } from "./City.tsx";
import { useAdapterLoader } from "./engine/useAdapterLoader.ts";
import { ErrorPanel } from "./hud/ErrorPanel.tsx";
import { LoadingScreen } from "./hud/LoadingScreen.tsx";
import { useMilestoneTracker } from "./hud/useMilestoneTracker.ts";
import "./design/fonts.ts";
import "./touch.css";
const OVERLAY = { position: "fixed", inset: 0, zIndex: 100 } as const;
/** One boot attempt; a retry remounts it so the milestone tracker starts fresh. */
function Boot({ onRetry }: { readonly onRetry: () => void }) {
  const tracker = useMilestoneTracker();
  const { state } = useAdapterLoader(tracker);
  const { reach } = tracker;
  const onSceneReady = useCallback(() => reach("scene-ready"), [reach]);
  if (state.status === "error") return <ErrorPanel message={state.message} onRetry={onRetry} />;
  return (
    <>
      {state.status === "ready" && (
        <City adapter={state.adapter} initialLayout={state.layout} onSceneReady={onSceneReady} />
      )}
      {tracker.state.kind !== "done" && (
        <div style={OVERLAY}><LoadingScreen state={tracker.state} /></div>
      )}
    </>
  );
}
export default function App() {
  const [attempt, setAttempt] = useState(0);
  useEffect(() => applyCssVars(document.documentElement.style), []);
  return <Boot key={attempt} onRetry={() => setAttempt((n) => n + 1)} />;
}
