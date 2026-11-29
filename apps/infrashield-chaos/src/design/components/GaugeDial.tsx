import type { CSSProperties, JSX } from "react";
import { FONT_MONO } from "../fonts.ts";
import { ZONES, arcPath, buildTicks, polar } from "./gaugeTicks.ts";
export const CX = 100;
export const CY = 100;
const R_BAND = 86;
const R_TICK = 80;
const R_NUMERAL = 57;
const NEEDLE_LEN = 70;
const TICKS = buildTicks(CX, CY, R_TICK, 9, 4);
const NUMERAL: CSSProperties = { font: `11px ${FONT_MONO}`, fill: "var(--is-label)" };
export interface GaugeDialProps {
  /** Angle currently shown (degrees from vertical). */
  readonly angle: number;
  /** Final angle, exposed for inspection. */
  readonly targetAngle: number;
  readonly needleColor: string;
}
/** SVG dial face: zone bands, ticks, numerals, needle and pivot cap. */
export function GaugeDial({ angle, targetAngle, needleColor }: GaugeDialProps): JSX.Element {
  const needle: CSSProperties = {
    transform: `rotate(${angle}deg)`,
    transformOrigin: `${CX}px ${CY}px`,
  };
  return (
    <svg viewBox="0 0 200 150" width="100%" style={{ display: "block", maxWidth: 220 }} aria-hidden="true" focusable="false">
      {ZONES.map((z) => (
        <path key={z.tone} d={arcPath(CX, CY, R_BAND, z.from, z.to)} fill="none"
          style={{ stroke: `var(--is-${z.tone})` }} strokeWidth={3} data-zone={z.tone} />
      ))}
      {TICKS.map((t) => (
        <line key={t.value} x1={t.inner.x} y1={t.inner.y} x2={t.outer.x} y2={t.outer.y}
          style={{ stroke: t.major ? "var(--is-label)" : "var(--is-muted)" }} strokeWidth={t.major ? 1.5 : 1} />
      ))}
      {TICKS.filter((t) => t.major).map((t) => {
        const p = polar(CX, CY, R_NUMERAL, t.angle);
        return (
          <text key={t.value} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" style={NUMERAL}>
            {t.value}
          </text>
        );
      })}
      <g style={needle} data-testid="gauge-needle" data-angle={targetAngle}>
        <line x1={CX} y1={CY + 12} x2={CX} y2={CY - NEEDLE_LEN} style={{ stroke: needleColor }} strokeWidth={2.5} />
      </g>
      <circle cx={CX} cy={CY} r={7} style={{ fill: "var(--is-label)", stroke: "var(--is-rail)" }} strokeWidth={1} />
    </svg>
  );
}
