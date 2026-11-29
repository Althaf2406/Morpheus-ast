import type { DungeonTelemetry } from "../../adapter.ts";
import { Grimoire } from "../../hud/Grimoire.tsx";
import { InspectorDock } from "../../hud/inspector/InspectorDock.tsx";
import { InspectorPanel } from "../../hud/inspector/InspectorPanel.tsx";
import { Altar } from "../../hud/Altar.tsx";
import { useEntryTargets } from "../../hud/useEntryTargets.ts";
import { useEntryTimestamps } from "../../hud/useEntryTimestamps.ts";
import { visualStateOf } from "../../spells/spellState.ts";
import type { SpellGame } from "../../spells/useSpellGame.ts";
import { PanelLayout } from "./PanelLayout.tsx";
interface Props {
  readonly game: SpellGame;
  readonly inspector: { readonly open: boolean; readonly toggle: () => void };
  /** Telemetry when the inspector is open (desktop); read on demand inside the sheet. */
  readonly telemetry: DungeonTelemetry | null;
  readonly readTelemetry: () => DungeonTelemetry;
}
/** Reads telemetry only while the sheet shows it. */
function SheetInspector({ read }: { readonly read: () => DungeonTelemetry }) {
  return <InspectorPanel telemetry={read()} />;
}
/** Inspector, grimoire and altar: HUD overlays on desktop, Bottom_Sheet tabs on a small screen. */
export function DungeonPanels({ game, inspector, telemetry, readTelemetry }: Props) {
  const { state, selected } = game;
  const timestamps = useEntryTimestamps(state.history);
  const targets = useEntryTargets(state.history, game.lookup);
  const altar = (
    <Altar
      selected={selected}
      visual={selected === null ? "ALIVE" : visualStateOf(state, selected.entity.entityId)}
      pending={state.pending}
      castEnabled={game.castEnabled}
      undoEnabled={game.undoEnabled}
      onCast={game.cast}
      onUndo={game.undo}
    />
  );
  const grimoire = <Grimoire history={state.history} timestamps={timestamps} targets={targets} />;
  const desktop = (
    <>
      <InspectorDock open={inspector.open} telemetry={telemetry} onToggle={inspector.toggle} />
      {grimoire}
      {altar}
    </>
  );
  const panels = [
    { id: "spells", label: "Spells", content: <div className="hud-sheet-panel">{altar}</div> },
    { id: "grimoire", label: "Grimoire", content: <div className="hud-sheet-panel">{grimoire}</div> },
    {
      id: "inspector",
      label: "Inspector",
      content: <div className="hud-sheet-panel"><SheetInspector read={readTelemetry} /></div>,
    },
  ];
  return <PanelLayout panels={panels} desktop={desktop} />;
}
