import { useCallback, useMemo, useState } from "react";
import type { FindingCategoryTag } from "./components/dungeon/roomTint.ts";
import type { DungeonLayout, NecroCompilerAdapter } from "./adapter.ts";
import { createCastVfxPlayer } from "./components/dungeon/castVfxPlayer.ts";
import { useVfxJobs } from "./components/dungeon/useVfxJobs.ts";
import { SceneRegion } from "./components/dungeon/SceneRegion.tsx";
import { DungeonPanels } from "./components/panels/DungeonPanels.tsx";
import type { SceneMode, SceneModeEvent } from "./engine/sceneMode.ts";
import { useLayoutRefresh } from "./engine/useLayoutRefresh.ts";
import { ErrorBoundary } from "./hud/ErrorBoundary.tsx";
import { ErrorToast } from "./hud/ErrorToast.tsx";
import { useInspectorOpen } from "./hud/inspector/useInspectorOpen.ts";
import { LayoutNotices } from "./hud/load/LayoutNotices.tsx";
import { RepoControls } from "./hud/load/RepoControls.tsx";
import "./design/typography.css";
import "./design/panel.css";
import "./design/button.css";
import { tokensStyle } from "./design/tokens.ts";
import { countMonsters, totalMonsters } from "./hud/counters.ts";
import { tallyModel } from "./hud/tallyCounters.ts";
import { TitlePlaque } from "./hud/TitlePlaque.tsx";
import { isVictory } from "./hud/victory.ts";
import { VictoryPlaque } from "./hud/VictoryPlaque.tsx";
import { Vignette } from "./hud/Vignette.tsx";
import { useSpellGame } from "./spells/useSpellGame.ts";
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
/** Hover only drives the in-scene Name_Label; monster details live in the Altar card. */
const NO_HOVER = (): void => undefined;
/** The game: the real adapter is the spell caster, and the layout follows the real code. */
export function Dungeon(props: DungeonProps) {
  const { adapter, initialLayout, loaded, mode, dispatchMode, onOpenLoad, onBackToSample } = props;
  const [layout, setLayout] = useState(initialLayout);
  const game = useSpellGame(layout, adapter);
  const { state } = game;
  const vfxJobs = useVfxJobs(state.history);
  // One player per dungeon: it outlives scene rebuilds and tells the layout refresh when to run.
  const [player] = useState(createCastVfxPlayer);
  useLayoutRefresh(adapter, setLayout, vfxJobs, player);
  const inspector = useInspectorOpen();
  // Re-read when a spell is cast or undone, or the layout is refreshed.
  const telemetry = useMemo(
    () => (inspector.open ? adapter.getTelemetry() : null),
    [adapter, inspector.open, state.history, state.pending, layout]
  );
  const readTelemetry = useCallback(() => adapter.getTelemetry(), [adapter]);
  const onSceneError = useCallback(() => dispatchMode({ type: "boundary-error" }), [dispatchMode]);
  const [flash, setFlash] = useState(false);
  // Remaining (not yet purified) tinted findings per category.
  const tally = useMemo(() => {
    const findings: { category: FindingCategoryTag }[] = [];
    for (const room of layout.rooms) {
      for (const e of room.entities) {
        if (e.categoryTag != null && state.states.get(e.entityId) !== "PURIFIED") findings.push({ category: e.categoryTag });
      }
    }
    return tallyModel(findings, state.states);
  }, [layout, state.states]);
  const counts = useMemo(() => countMonsters(totalMonsters(layout), state.states), [layout, state.states]);
  const castableIds = useMemo(() => {
    const ids = new Set<string>();
    for (const [id, target] of game.lookup) if (target.entity.suggestedSpell !== null) ids.add(id);
    return ids;
  }, [game.lookup]);
  const is3d = mode === "scene-3d";
  return (
    <div className="game-root" style={tokensStyle}>
      <ErrorBoundary key={mode} region="Dungeon view" onSceneError={onSceneError} onBackToSample={onBackToSample}>
        <SceneRegion
          mode={mode}
          adapter={adapter}
          layout={layout}
          entityStates={state.states}
          selectedEntityId={state.selectedId}
          loaded={loaded}
          vfxPlayer={player}
          onTallyFlash={setFlash}
          onSelectEntity={game.select}
          onHoverEntity={NO_HOVER}
          onSceneReady={props.onSceneReady}
          onOpenLoad={onOpenLoad}
          onBackToSample={onBackToSample}
        />
      </ErrorBoundary>
      {is3d && (
        <>
          <TitlePlaque tally={tally} remaining={counts.aliveCount} total={counts.totalCount} flash={flash} />
          <RepoControls loaded={loaded} onOpenLoad={onOpenLoad} onBackToSample={onBackToSample} />
          <LayoutNotices layout={layout} />
        </>
      )}
      {is3d && (
        <ErrorBoundary region="Panels" onBackToSample={onBackToSample}>
          <DungeonPanels game={game} inspector={inspector} telemetry={telemetry} readTelemetry={readTelemetry} />
        </ErrorBoundary>
      )}
      {is3d && <VictoryPlaque visible={isVictory(castableIds, state.states)} />}
      {is3d && <Vignette />}
      <ErrorToast message={state.error} onDismiss={game.dismissError} />
    </div>
  );
}

