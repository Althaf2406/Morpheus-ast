import type { FaultType } from "../../adapter.ts";
import { Panel } from "../../design/components/Panel.tsx";
import { FaultTypeSelect } from "./FaultTypeSelect.tsx";
import { InjectFaultButton } from "./InjectFaultButton.tsx";

interface Props {
  readonly faultType: FaultType;
  readonly onFaultTypeChange: (next: FaultType) => void;
  readonly isActive: boolean;
  readonly onInject: () => void;
  readonly onReset: () => void;
}

const POSITION: React.CSSProperties = { position: "absolute", top: "var(--console-top)", left: 16 };
const ROW: React.CSSProperties = { display: "flex", alignItems: "flex-end", gap: 12 };

/** Fault Console panel: fault type picker and guarded Inject/Reset action. */
export function FaultToolbar({ faultType, onFaultTypeChange, isActive, onInject, onReset }: Props) {
  return (
    <div role="toolbar" aria-label="Fault controls" data-tour="fault-toolbar" className="fault-toolbar" style={POSITION}>
      <Panel idTag="PNL-02 // FAULT CONSOLE" hazard>
        <div style={ROW}>
          <FaultTypeSelect value={faultType} onChange={onFaultTypeChange} />
          <InjectFaultButton isActive={isActive} onInject={onInject} onReset={onReset} />
        </div>
      </Panel>
    </div>
  );
}
