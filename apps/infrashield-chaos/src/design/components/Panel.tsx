import type { JSX, ReactNode } from "react";
import "../panel.css";
import { IdTag } from "./IdTag";

export { formatIdTag } from "./IdTag";

export interface PanelProps {
  /** e.g. "PNL-02 // FAULT CONSOLE" */
  readonly idTag: string;
  /** Hazard-stripe trim; only the Fault_Console passes true. */
  readonly hazard?: boolean;
  /** Tighter body padding for the Instrument Rack, which must fit one screen. */
  readonly dense?: boolean;
  readonly children: ReactNode;
}

export function Panel({ idTag, hazard = false, dense = false, children }: PanelProps): JSX.Element {
  const className = ["is-panel", hazard ? "is-panel--hazard" : "", dense ? "is-panel--dense" : ""]
    .filter((c) => c !== "").join(" ");
  return (
    <section className={className} aria-label={idTag}>
      <IdTag text={idTag} />
      <div className="is-panel__body">{children}</div>
    </section>
  );
}
