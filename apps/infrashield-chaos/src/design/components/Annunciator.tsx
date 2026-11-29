import type { JSX } from "react";
import "../controls.css";
import "./annunciator.css";
import { Led } from "./Led";
import type { LampSpec } from "./annunciatorOrder";

export { orderLamps, litIdsFromCount, type LampSpec } from "./annunciatorOrder";

export interface AnnunciatorProps {
  /** Already in Reveal_Order, target first; DOM order equals array order. */
  readonly lamps: readonly LampSpec[];
  /** Which lamps are currently lit (drives the cascade reveal). */
  readonly litIds: ReadonlySet<string>;
  /** Show at most this many tiles, then a "+N more" line. Default: all. */
  readonly maxLamps?: number;
}

export function Annunciator({ lamps, litIds, maxLamps = Number.POSITIVE_INFINITY }: AnnunciatorProps): JSX.Element {
  const shown = lamps.slice(0, maxLamps);
  const hidden = lamps.length - shown.length;
  return (
    <>
    <ul className="is-annunciator" aria-label="Annunciator">
      {shown.map((lamp) => {
        const lit = litIds.has(lamp.id);
        const tone = lamp.kind === "target" ? "danger" : "caution";
        return (
          <li
            key={lamp.id}
            className={`is-lamp is-lamp--${lamp.kind}${lit ? " is-lamp--lit" : ""}`}
            data-kind={lamp.kind}
            data-lit={lit ? "true" : "false"}
            title={lamp.label}
            aria-label={lamp.label}
          >
            <Led state={lit ? "steady" : "off"} tone={tone} reducedMotion />
            <span className="is-label is-lamp__text">{lamp.short ?? lamp.label}</span>
          </li>
        );
      })}
    </ul>
    {hidden > 0 && <div className="is-label is-lamp-more">+{hidden} more</div>}
    </>
  );
}
