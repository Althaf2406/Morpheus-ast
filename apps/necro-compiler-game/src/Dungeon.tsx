import { useCallback, useMemo, useState } from "react";
import type { DungeonLayout, NecroCompilerAdapter } from "./adapter.ts";
import type { PickHit } from "./components/dungeon/monsterPicker.ts";
import { SceneRegion } from "./components/dungeon/SceneRegion.tsx";
import { DungeonPanels } from "./components/panels/DungeonPanels.tsx";
import type { SceneMode, SceneModeEvent } from "./engine/sceneMode.ts";
import { useLayoutRefresh } from "./engine/useLayoutRefresh.ts";
import { CounterBar } from "./hud/CounterBar.tsx";
import { countMonsters, totalMonsters } from "./hud/counters.ts";
import { ErrorBoundary } from "./hud/ErrorBoundary.tsx";
import { ErrorToast } from "./hud/ErrorToast.tsx";
import { HudTitle } from "./hud/HudTitle.tsx";
import { useInspectorOpen } from "./hud/inspector/useInspectorOpen.ts";
import { LayoutNotices } from "./hud/load/LayoutNotices.tsx";
import { RepoControls } from "./hud/load/RepoControls.tsx";
import { MonsterTooltip } from "./hud/MonsterTooltip.tsx";
import { paletteStyle } from "./hud/palette.ts";
import { useSpellGame } from "./spells/useSpellGame.ts";
const GOAL_LINE = "Exorcise code smells. Every spell edits real code.";
export interface DungeonProps {
  readonly adapter: NecroCompilerAdapter;
  readonly initialLayout: DungeonLayout;
  readonly loaded: boolean;
  readonly mode: SceneMode;
  readonly dispatchMode: (event: SceneModeEvent) => void;
  /** Emits the scene-ready milestone; must be referentially stable. */
  readonly onSceneReady: () => void;
  readonly onOpenLoad: () => void;
  readonly onBackToSample: () => void;
}
/** The game: the real adapter is the spell caster, and the layout follows the real code. */
export function Dungeon(props: DungeonProps) {
  const { adapter, initialLayout, loaded, mode, dispatchMode, onOpenLoad, onBackToSample } = props;
  const [layout, setLayout] = useState(initialLayout);
  const game = useSpellGame(layout, adapter);
  const { state } = game;
  useLayoutRefresh(adapter, setLayout, state.pending, state.error);
  const inspector = useInspectorOpen();
  // Re-read when a spell is cast or undone, or the layout is refreshed.
  const telemetry = useMemo(
    () => (inspector.open ? adapter.getTelemetry() : null),
    [adapter, inspector.open, state.history, state.pending, layout]
  );
  const readTelemetry = useCallback(() => adapter.getTelemetry(), [adapter]);
  const onSceneError = useCallback(() => dispatchMode({ type: "boundary-error" }), [dispatchMode]);
  const [hover, setHover] = useState<PickHit | null>(null);
  const hovered = hover === null ? undefined : game.lookup.get(hover.entityId);
  const totalCount = useMemo(() => totalMonsters(initialLayout), [initialLayout]);
  const counts = countMonsters(totalCount, state.states);
  const is3d = mode === "scene-3d";
  return (
    <div className="game-root" style={paletteStyle}>
      <ErrorBoundary key={mode} region="Dungeon view" onSceneError={onSceneError} onBackToSample={onBackToSample}>
        <SceneRegion
          mode={mode}
          adapter={adapter}
          layout={layout}
          entityStates={state.states}
          selectedEntityId={state.selectedId}
          loaded={loaded}
          onSelectEntity={game.select}
          onHoverEntity={setHover}
          onSceneReady={props.onSceneReady}
          onOpenLoad={onOpenLoad}
          onBackToSample={onBackToSample}
        />
      </ErrorBoundary>
      {is3d && (
        <>
          <HudTitle goalLine={GOAL_LINE}>
            <CounterBar {...counts} />
          </HudTitle>
          <RepoControls loaded={loaded} onOpenLoad={onOpenLoad} onBackToSample={onBackToSample} />
          <LayoutNotices layout={layout} />
        </>
      )}
      {is3d && hover !== null && hovered !== undefined && <MonsterTooltip hit={hover} target={hovered} />}
      {is3d && (
        <ErrorBoundary region="Panels" onBackToSample={onBackToSample}>
          <DungeonPanels game={game} inspector={inspector} telemetry={telemetry} readTelemetry={readTelemetry} />
        </ErrorBoundary>
      )}
      <ErrorToast message={state.error} onDismiss={game.dismissError} />
    </div>
  );
}
