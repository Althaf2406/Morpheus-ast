import { Suspense } from "react";
import type { CyberCityLayout } from "../../adapter.ts";
import { LazyScene } from "../../engine/LazyScene.tsx";
import type { SceneMode } from "../../engine/sceneMode.ts";
import { FallbackView } from "./FallbackView.tsx";
interface Props {
  readonly mode: SceneMode;
  readonly layout: CyberCityLayout;
  readonly selectedId: string | null;
  readonly isPatchApplied?: boolean;
  readonly isLoaded: boolean;
  /** Stable callbacks: the scene and the fallback emit scene-ready from effects keyed on them. */
  readonly onSelect: (id: string | null) => void;
  readonly onSceneReady: () => void;
  readonly onOpenLoad: () => void;
  readonly onBackToSample: () => void;
}
const reload = (): void => window.location.reload();
/** The lazily loaded 3D city in `scene-3d`, the 2D findings view in either fallback mode. */
export function SceneRegion(props: Props) {
  const { mode, layout, selectedId, isPatchApplied, isLoaded, onSelect, onSceneReady, onOpenLoad, onBackToSample } = props;
  if (mode === "probing") return null;
  if (mode === "scene-3d") {
    return (
      <Suspense fallback={null}>
        <LazyScene layout={layout} selectedId={selectedId} isPatchApplied={isPatchApplied} onSelect={onSelect} onReady={onSceneReady} />
      </Suspense>
    );
  }
  return (
    <FallbackView
      findings={layout.securityFindings}
      unrestorable={mode === "fallback-unrestorable"}
      isLoaded={isLoaded}
      onReload={reload}
      onOpenLoad={onOpenLoad}
      onBackToSample={onBackToSample}
      onSceneReady={onSceneReady}
    />
  );
}
