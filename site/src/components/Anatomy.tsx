import type { ReactElement } from "react";
import { AnatomyBody } from "./AnatomyBodies";
import { BODIES, ENGINE_PATH, STAGES } from "./anatomyData";
import { HORIZONTAL, VERTICAL } from "./anatomyLayout";
import { useWideLayout } from "./useWideLayout";
import "./anatomy.css";
export function Anatomy(): ReactElement {
  const layout = useWideLayout() ? HORIZONTAL : VERTICAL;
  const { engine, nameOffset, lineOffset, anchor } = layout;
  return (
    <section className="section anatomy" aria-labelledby="anatomy-title">
      <p className="eyebrow">The anatomy</p>
      <h2 id="anatomy-title" className="section-title">
        Anatomy of the skeleton
      </h2>
      <svg
        className="anatomy-diagram"
        data-layout={layout.id}
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        role="img"
        aria-labelledby="anatomy-svg-title anatomy-svg-desc"
      >
        <title id="anatomy-svg-title">Anatomy of the skeleton</title>
        <desc id="anatomy-svg-desc">
          A spine of four stages: 1 Parse, 2 Analyze, 3 Mutate, 4 Verify with SHA-256. Three
          branches leave the spine to NECRO-COMPILER, InfraShield 3D and the morpheus CLI. Each
          body names the file through which it reaches the engine.
        </desc>
        {layout.branches
          .map((d, i) => ({ d, kind: BODIES[i]?.kind ?? "cli" }))
          .reverse()
          .map(({ d, kind }) => (
            <path key={kind} className={`anatomy-branch anatomy-branch--${kind}`} d={d} />
          ))}
        <g data-node="engine">
          <path className="anatomy-spine" d={layout.spine} />
          <text className="anatomy-path" data-path="" x={engine.x} y={engine.y}>
            {ENGINE_PATH}
          </text>
          {STAGES.map((stage, i) => {
            const at = layout.stages[i];
            if (at === undefined) return null;
            return (
              <g key={stage.name} className="anatomy-stage" data-stage={i + 1}>
                <circle className="anatomy-callout" cx={at.x} cy={at.y} r={14} />
                <text className="anatomy-callout-num" x={at.x} y={at.y}>
                  {i + 1}
                </text>
                <text className="anatomy-stage-name" x={at.x + nameOffset.x} y={at.y + nameOffset.y} textAnchor={anchor}>
                  {stage.name}
                </text>
                <text className="anatomy-stage-line" x={at.x + lineOffset.x} y={at.y + lineOffset.y} textAnchor={anchor}>
                  {stage.line}
                </text>
              </g>
            );
          })}
        </g>
        {BODIES.map((body, i) => {
          const at = layout.bodies[i];
          return at === undefined ? null : <AnatomyBody key={body.kind} body={body} at={at} />;
        })}
      </svg>
      <p className="anatomy-note">
        <code>pnpm run lint:boundaries</code> fails if the core imports from <code>apps/</code> or the
        CLI, or if an app imports any core path other than <code>contracts</code>. Only each
        app&apos;s <code>adapter.ts</code> may also import the core index.
      </p>
    </section>
  );
}
