import { useCallback, useState } from "react";
import { useAudioEngine } from "./audio";
import { useAdapterLoader } from "./engine/useAdapterLoader.ts";
import { Game } from "./Game.tsx";
import { ErrorPanel } from "./hud/ErrorPanel.tsx";
import { LoadingScreen } from "./hud/LoadingScreen.tsx";
import { useMilestoneTracker } from "./hud/useMilestoneTracker.ts";
import "./hud/sheet.css";
const OVERLAY = { position: "fixed", inset: 0, zIndex: 2000 } as const;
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
        <Game adapter={state.adapter} initialLayout={state.layout} onSceneReady={onSceneReady} />
      )}
      {tracker.state.kind !== "done" && (
        <div style={OVERLAY}><LoadingScreen state={tracker.state} /></div>
      )}
    </>
  );
}
export default function App() {
  useAudioEngine();
  const [attempt, setAttempt] = useState(0);
  return <Boot key={attempt} onRetry={() => setAttempt((n) => n + 1)} />;
}
