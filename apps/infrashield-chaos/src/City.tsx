import { useCallback } from "react";
import type { CSSProperties } from "react";
import type { CyberCityLayout, InfraShieldAdapter } from "./adapter";
import { useAudioEngine } from "./audio";
import { CityNotices } from "./components/city/CityNotices.tsx";
import { FaultToolbar } from "./components/city/FaultToolbar.tsx";
import { SceneRegion } from "./components/city/SceneRegion.tsx";
import { LoadControls } from "./components/load/LoadControls.tsx";
import { LoadDialog } from "./components/load/LoadDialog.tsx";
import { CityPanels } from "./components/panels/CityPanels.tsx";
import { useIsSmallScreen } from "./components/panels/useIsSmallScreen.ts";
import { useSceneMode } from "./engine/useSceneMode.ts";
import { useCityController } from "./hooks/useCityController.ts";
import { useCityLoad } from "./hooks/useCityLoad.ts";
import { useInspectorOpen } from "./hooks/useInspectorOpen.ts";
import { ErrorBoundary } from "./hud/ErrorBoundary.tsx";
import { TourChrome } from "./tour/TourChrome.tsx";
import { useTour } from "./tour/useTour.ts";
import { FONT_MONO } from "./design/fonts.ts";
const ACTION_ERROR: CSSProperties = {
  position: "absolute", bottom: 16, left: 16, padding: "8px 12px", maxWidth: 480,
  background: "var(--is-board)", color: "var(--is-label)", border: "1px solid var(--is-danger)", borderLeftWidth: 6, borderRadius: 0,
  fontFamily: FONT_MONO, fontSize: 14,
};
interface Props {
  readonly adapter: InfraShieldAdapter;
  readonly initialLayout: CyberCityLayout;
  /** Emits the scene-ready milestone; must be referentially stable. */
  readonly onSceneReady: () => void;
}
export function City({ adapter, initialLayout, onSceneReady }: Props) {
  const audio = useAudioEngine();
  const city = useCityController(adapter, initialLayout);
  const inspector = useInspectorOpen();
  const load = useCityLoad(adapter, city.switchRepository);
  const { mode, dispatch } = useSceneMode();
  const small = useIsSmallScreen();
  const hasRepoParam = load.pendingRepo !== null;
  const tour = useTour("infra", { hasRepoParam, loadSummaryOpen: hasRepoParam || load.repo.dialogOpen });
  const onBoundaryError = useCallback(() => dispatch({ type: "boundary-error" }), [dispatch]);
  const message = city.actionError ?? load.error;
  const isPanelOpen = city.layout.activeFault !== null || city.isPatchApplied;
  const fullWidth = small || !isPanelOpen || mode !== "scene-3d";
  const { openDialog } = load.repo;
  const leaveDialog = (): void => { load.onClose(); load.onBack(); };
  return (
    <div style={{ width: "100vw", height: "100vh", position: "relative" }}>
      <div style={{ width: fullWidth ? "100vw" : "calc(100vw - 320px)", height: "100vh" }}>
        <ErrorBoundary key={mode} region="3D scene" onSceneError={onBoundaryError} onBackToSample={load.onBack}>
          <SceneRegion
            mode={mode}
            layout={city.layout}
            selectedId={city.selectedId}
            isPatchApplied={city.isPatchApplied}
            isLoaded={load.repo.isLoaded}
            onSelect={city.setSelectedId}
            onSceneReady={onSceneReady}
            onOpenLoad={openDialog}
            onBackToSample={load.onBack}
          />
        </ErrorBoundary>
      </div>
      {mode === "scene-3d" && (
        <>
          <FaultToolbar
            faultType={city.faultType}
            onFaultTypeChange={city.setFaultType}
            isActive={city.layout.activeFault !== null}
            onInject={city.inject}
            onReset={city.reset}
          />
          <LoadControls isLoaded={load.repo.isLoaded} onOpen={openDialog} onBack={load.onBack} />
        </>
      )}
      {mode === "scene-3d" && !isPanelOpen && <CityNotices layout={city.layout} />}
      <ErrorBoundary region="Load dialog" onBackToSample={leaveDialog}>
        {load.repo.dialogOpen && (
          <LoadDialog
            onLoad={load.onLoad}
            onLoadGitHub={load.onLoadGitHub}
            onClose={load.onClose}
            initialTab={load.pendingRepo === null ? undefined : "github"}
            initialRepo={load.pendingRepo ?? undefined}
            autoStart={load.pendingRepo !== null}
          />
        )}
      </ErrorBoundary>
      {mode === "scene-3d" && (
        <>
          <ErrorBoundary region="Panels" onBackToSample={load.onBack}>
            <CityPanels
              adapter={adapter}
              city={city}
              inspector={inspector}
              muted={audio.muted}
              onToggleMute={audio.toggleMute}
              onReplayTour={tour.replay}
            />
          </ErrorBoundary>
          <TourChrome tour={tour} small={small} muted={audio.muted} onToggleMute={audio.toggleMute} />
        </>
      )}
      {message !== null && message.trim() !== "" && <div role="alert" className="action-error" style={ACTION_ERROR}>{message}</div>}
    </div>
  );
}
