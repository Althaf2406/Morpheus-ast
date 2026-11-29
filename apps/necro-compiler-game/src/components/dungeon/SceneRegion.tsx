import { Suspense, useMemo } from "react";
import type { PendingSpell } from "../../spells/spellState.ts";
import type { DungeonLayout, NecroCompilerAdapter } from "../../adapter.ts";
import type { EntityVisualState } from "../../entities/entityTransition.ts";
import { LazyScene } from "../../engine/LazyScene.tsx";
import type { SceneMode } from "../../engine/sceneMode.ts";
import { FallbackView } from "./FallbackView.tsx";
import type { PickHit } from "./monsterPicker.ts";
interface Props {
  readonly mode: SceneMode;
  readonly adapter: NecroCompilerAdapter;
  readonly layout: DungeonLayout;
  readonly entityStates: ReadonlyMap<string, EntityVisualState>;
  readonly selectedEntityId: string | null;
  readonly loaded: boolean;
  readonly pending: PendingSpell | null;
  readonly onTallyFlash: (active: boolean) => void;
  readonly onSelectEntity: (entityId: string | null) => void;
  readonly onHoverEntity: (hit: PickHit | null) => void;
  /** Stable callback: the scene and the fallback emit scene-ready from effects keyed on it. */
  readonly onSceneReady: () => void;
  readonly onOpenLoad: () => void;
  readonly onBackToSample: () => void;
}
const reload = (): void => window.location.reload();
/** The lazily loaded 3D dungeon in `scene-3d`, the 2D findings view in either fallback mode. */
export function SceneRegion(props: Props) {
  const { mode, adapter, layout, loaded, onSceneReady } = props;
  // Read only for the 2D list; re-read whenever the layout follows a spell, an undo or a switch.
  const isFallback = mode === "fallback" || mode === "fallback-unrestorable";
  const findings = useMemo(() => (isFallback ? adapter.getFindings() : []), [adapter, layout, isFallback]);
  if (mode === "probing") return null;
  if (mode === "scene-3d") {
    return (
      <Suspense fallback={null}>
        <LazyScene
          layout={layout}
          entityStates={props.entityStates}
          selectedEntityId={props.selectedEntityId}
          onSelectEntity={props.onSelectEntity}
          onHoverEntity={props.onHoverEntity}
          onReady={onSceneReady}
          pending={props.pending}
          onTallyFlash={props.onTallyFlash}
        />
      </Suspense>
    );
  }
  return (
    <FallbackView
      findings={findings}
      unrestorable={mode === "fallback-unrestorable"}
      loaded={loaded}
      onReload={reload}
      onOpenLoad={props.onOpenLoad}
      onBackToSample={props.onBackToSample}
      onSceneReady={onSceneReady}
    />
  );
}
