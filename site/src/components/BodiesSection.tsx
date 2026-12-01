import { Fragment, useState } from "react";
import type { FocusEvent, ReactElement } from "react";
import { BodyVideo } from "./BodyVideo";
import type { BodyWorld } from "./BodyVideo";
import { SpineLine } from "./SpineLine";
import "./bodiesSection.css";

export interface BodiesSectionProps {
  /** Overrides the prefers-reduced-motion media query (used by tests). */
  readonly reducedMotion?: boolean;
}

const WORLD_ORDER: readonly BodyWorld[] = ["necro", "infra"];

/** Two full-bleed Body_Videos joined by a Spine_Line. Hover or focus expands one half. */
export function BodiesSection({ reducedMotion }: BodiesSectionProps): ReactElement {
  const [hovered, setHovered] = useState<BodyWorld | null>(null);
  const [focused, setFocused] = useState<BodyWorld | null>(null);
  const expanded = hovered ?? focused;

  const onBlur = (event: FocusEvent<HTMLDivElement>): void => {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(null);
  };

  return (
    <section id="demo" className="bodies" aria-labelledby="bodies-title">
      <div className="section bodies-head">
        <h2 id="bodies-title" className="section-title">
          Three bodies, one skeleton
        </h2>
      </div>
      <div className="bodies-row" data-expanded={expanded ?? undefined}>
        {WORLD_ORDER.map((world, i) => (
          <Fragment key={world}>
            {i === 1 && <SpineLine />}
            <div
              className={`bodies-half bodies-half--${world}`}
              onMouseEnter={() => setHovered(world)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setFocused(world)}
              onBlur={onBlur}
            >
              <BodyVideo world={world} reducedMotion={reducedMotion} />
            </div>
          </Fragment>
        ))}
      </div>
    </section>
  );
}
