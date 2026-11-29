import type { CityController } from "../../hooks/useCityController.ts";
import type { InfraShieldAdapter } from "../../adapter.ts";
import { MuteToggle } from "../../audio";
import { ReplayButton } from "../../tour/ReplayButton.tsx";
import { InspectorDock } from "./InspectorDock.tsx";
import { InspectorPanel } from "./InspectorPanel.tsx";
import { PanelLayout } from "./PanelLayout.tsx";
import { SREDashboardPanel } from "./SREDashboardPanel.tsx";
interface Props {
  readonly adapter: InfraShieldAdapter;
  readonly city: CityController;
  readonly inspector: { readonly open: boolean; readonly toggle: () => void };
  readonly muted: boolean;
  readonly onToggleMute: () => void;
  readonly onReplayTour: () => void;
}
/** Reads telemetry only while the sheet shows it. */
function SheetInspector({ adapter }: { readonly adapter: InfraShieldAdapter }) {
  return <InspectorPanel telemetry={adapter.getInspectorTelemetry()} />;
}
/** Fault Console sits at the left (FaultToolbar), the Instrument Rack at the right; on a small screen the same content moves into Bottom_Sheet tabs (replay and mute move to TourChrome there). */
export function CityPanels({ adapter, city, inspector, muted, onToggleMute, onReplayTour }: Props) {
  const controls = (
    <>
      <ReplayButton onReplay={onReplayTour} />
      <MuteToggle muted={muted} onToggle={onToggleMute} />
    </>
  );
  const dashboard = (embedded: boolean) => (
    <SREDashboardPanel
      adapter={adapter}
      layout={city.layout}
      patch={city.patch}
      isPatchApplied={city.isPatchApplied}
      onApplyPatch={city.applyPatch}
      onRollback={city.rollback}
      embedded={embedded}
    />
  );
  const desktop = (
    <>
      <InspectorDock
        key={city.repoEpoch}
        open={inspector.open}
        telemetry={inspector.open ? adapter.getInspectorTelemetry() : null}
        onToggle={inspector.toggle}
        extra={controls}
      />
      {dashboard(false)}
    </>
  );
  const panels = [
    {
      id: "inspector",
      label: "Inspector",
      content: (
        <SheetInspector adapter={adapter} />
      ),
    },
    { id: "sre", label: "SRE", content: dashboard(true) },
  ];
  return <PanelLayout panels={panels} desktop={desktop} />;
}
