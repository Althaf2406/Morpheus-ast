import type { DungeonTelemetry } from "../../adapter.ts";
import { InspectorPanel } from "./InspectorPanel.tsx";

interface Props {
  readonly open: boolean;
  readonly telemetry: DungeonTelemetry | null;
  readonly onToggle: () => void;
}

/** Left column below the title plaque (see --plaque-bottom): the toggle button, and the inspector panel when it is open. */
export function InspectorDock({ open, telemetry, onToggle }: Props) {
  return (
    <div className="hud-inspector-dock">
      <button
        type="button"
        className="iw-btn-secondary hud-inspector-toggle"
        aria-expanded={open}
        aria-controls="hud-inspector"
        aria-keyshortcuts="I"
        onClick={onToggle}
      >
        <span>{open ? "Hide Inspector" : "Show Inspector"}</span>
        <kbd className="iw-chip" aria-hidden="true">I</kbd>
      </button>
      {open && telemetry !== null && <InspectorPanel telemetry={telemetry} onClose={onToggle} />}
    </div>
  );
}
