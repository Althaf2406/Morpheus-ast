import type { CSSProperties, JSX } from "react";
import { FONT_MONO } from "../fonts.ts";
import { GaugeDial } from "./GaugeDial.tsx";
import { clampGauge, needleAngle } from "./gaugeMath.ts";
import { useGaugeSweep } from "./useGaugeSweep.ts";
// --- Types ---
export interface GaugeProps {
  /** Value on a 0..100 scale; clamped, non-finite counts as 0. */
  readonly value: number;
  /** CSS color for the needle; defaults to the danger token. */
  readonly needleColor?: string;
  /** Overrides the detected prefers-reduced-motion preference. */
  readonly reducedMotion?: boolean;
}
// --- Styles ---
const WRAP: CSSProperties = {
  display: "flex", flexDirection: "column", alignItems: "center",
  width: "100%", maxWidth: 220, background: "var(--is-night)", border: "1px solid var(--is-rail)",
};
const READOUT_ROW: CSSProperties = { display: "flex", alignItems: "baseline", marginTop: 2, paddingBottom: 6 };
const READOUT: CSSProperties = {
  font: `56px ${FONT_MONO}`,
  fontVariantNumeric: "tabular-nums",
  color: "var(--is-phosphor)",
  lineHeight: 1.1,
};
const UNIT: CSSProperties = { font: `22px ${FONT_MONO}`, color: "var(--is-phosphor)", marginLeft: 4 };
// --- Component ---
export function Gauge({ value, needleColor = "var(--is-danger)", reducedMotion }: GaugeProps): JSX.Element {
  const clamped = clampGauge(value);
  const target = needleAngle(clamped);
  const angle = useGaugeSweep(target, reducedMotion);
  return (
    <div style={WRAP} data-testid="gauge">
      <GaugeDial angle={angle} targetAngle={target} needleColor={needleColor} />
      <div style={READOUT_ROW}>
        <span style={READOUT} data-testid="gauge-readout">{Math.round(clamped)}</span>
        <span style={UNIT} aria-hidden="true">%</span>
      </div>
    </div>
  );
}
