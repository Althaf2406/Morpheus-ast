import type { ReactElement } from "react";
import type { Body } from "./anatomyData";
import { BODY_HEIGHT, BODY_WIDTH, type Point } from "./anatomyLayout";
import "./anatomyBodies.css";
const W = BODY_WIDTH;
const H = BODY_HEIGHT;
function Plaque({ body }: { body: Body }): ReactElement {
  return (
    <>
      <rect className="plaque-plate" width={W} height={H} rx={6} />
      <rect className="plaque-inset" x={5} y={5} width={W - 10} height={H - 10} rx={3} />
      {[16, W - 16].flatMap((x) =>
        [16, H - 16].map((y) => <circle key={`${x}-${y}`} className="plaque-rivet" cx={x} cy={y} r={3} />),
      )}
      <text className="plaque-label" x={W / 2} y={46} textAnchor="middle">
        {body.label}
      </text>
      <text className="plaque-path" data-path="" x={W / 2} y={74} textAnchor="middle">
        {body.path}
      </text>
    </>
  );
}
function IdTag({ body }: { body: Body }): ReactElement {
  return (
    <>
      <rect className="tag-card" width={W} height={H} rx={4} />
      <rect className="tag-band" width={W} height={20} rx={4} />
      <rect className="tag-slot" x={W / 2 - 24} y={6} width={48} height={8} rx={4} />
      <text className="tag-label" x={W / 2} y={56} textAnchor="middle">
        {body.label}
      </text>
      <text className="tag-path" data-path="" x={W / 2} y={82} textAnchor="middle">
        {body.path}
      </text>
    </>
  );
}
function Chip({ body }: { body: Body }): ReactElement {
  return (
    <>
      <rect className="chip-window" width={W} height={H} rx={6} />
      <line className="chip-bar" x1={0} y1={24} x2={W} y2={24} />
      {[14, 28, 42].map((x) => (
        <circle key={x} className="chip-dot" cx={x} cy={12} r={3} />
      ))}
      <text className="chip-label" x={16} y={56}>
        <tspan className="chip-prompt">$</tspan> {body.label}
      </text>
      <text className="chip-path" data-path="" x={16} y={82}>
        {body.path}
      </text>
    </>
  );
}
export function AnatomyBody({ body, at }: { body: Body; at: Point }): ReactElement {
  return (
    <g className={`anatomy-body anatomy-body--${body.kind}`} data-node="consumer" transform={`translate(${at.x} ${at.y})`}>
      {body.kind === "necro" ? <Plaque body={body} /> : null}
      {body.kind === "infra" ? <IdTag body={body} /> : null}
      {body.kind === "cli" ? <Chip body={body} /> : null}
    </g>
  );
}
