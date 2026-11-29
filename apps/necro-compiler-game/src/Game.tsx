import { useState } from "react";
import type { DungeonLayout, NecroCompilerAdapter } from "./adapter.ts";
import { Dungeon } from "./Dungeon.tsx";
import { useRepoParam } from "./engine/useRepoParam.ts";
import { useRepository } from "./engine/useRepository.ts";
import { useSceneMode } from "./engine/useSceneMode.ts";
import { ErrorBoundary } from "./hud/ErrorBoundary.tsx";
import { LoadDialog } from "./hud/load/LoadDialog.tsx";
import { TourChrome } from "./tour/TourChrome.tsx";
interface Props {
  readonly adapter: NecroCompilerAdapter;
  readonly initialLayout: DungeonLayout;
  readonly onSceneReady: () => void;
}
/** Owns the active repository; the dungeon is keyed so every switch resets selection, history and inspector. */
export function Game({ adapter, initialLayout, onSceneReady }: Props) {
  const repo = useRepository(adapter, initialLayout);
  const param = useRepoParam(adapter, repo);
  // The WebGL probe and context-loss state outlive repository switches.
  const scene = useSceneMode();
  // A valid ?repo= opens the dialog on the GitHub tab and loads it once; closing ends the link flow.
  const [fromLink, setFromLink] = useState(param.initialRepo !== null);
  const [dialogOpen, setDialogOpen] = useState(param.initialRepo !== null);
  const [formatError, setFormatError] = useState(param.formatError);
  const close = (): void => {
    setDialogOpen(false);
    setFromLink(false);
  };
  const backToSample = (): void => void param.backToSample();
  return (
    <>
      <Dungeon
        key={repo.version}
        adapter={adapter}
        initialLayout={repo.layout}
        loaded={repo.loaded}
        mode={scene.mode}
        dispatchMode={scene.dispatch}
        onSceneReady={onSceneReady}
        onOpenLoad={() => setDialogOpen(true)}
        onBackToSample={backToSample}
      />
      {formatError !== null && (
        <div className="hud-panel hud-toast" role="alert">
          <span>{formatError}</span>
          <button type="button" className="iw-icon-btn" aria-label="Dismiss error" onClick={() => setFormatError(null)}>
            ×
          </button>
        </div>
      )}
      <ErrorBoundary region="Load dialog" onBackToSample={() => { close(); backToSample(); }}>
        {dialogOpen && (
          <LoadDialog
            onLoad={param.load}
            onLoadGitHub={param.loadGitHub}
            onClose={close}
            initialTab={fromLink ? "github" : undefined}
            initialRepo={fromLink && param.initialRepo !== null ? param.initialRepo : undefined}
            autoStart={fromLink}
          />
        )}
      </ErrorBoundary>
      {scene.mode === "scene-3d" && (
        <TourChrome hasRepoParam={param.initialRepo !== null} loadSummaryOpen={dialogOpen} />
      )}
    </>
  );
}
