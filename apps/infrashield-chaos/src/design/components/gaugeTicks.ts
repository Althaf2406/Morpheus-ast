// --- Pure dial geometry (no React, no colors) ---
import { GAUGE_MAX_ANGLE_DEG, GAUGE_MIN_ANGLE_DEG, needleAngle } from "./gaugeMath.ts";
export const MAJOR_STEP = 10;
export const MINOR_STEP = 2;
export interface Point { readonly x: number; readonly y: number }
export interface Tick {
  readonly value: number;
  readonly major: boolean;
  readonly angle: number;
  readonly outer: Point;
  readonly inner: Point;
}
export interface Zone {
  readonly from: number;
  readonly to: number;
  readonly tone: "safe" | "caution" | "danger";
}
export const ZONES: readonly Zone[] = [
  { from: 0, to: 30, tone: "safe" },
  { from: 30, to: 60, tone: "caution" },
  { from: 60, to: 100, tone: "danger" },
];
/** Point at `angleDeg` (0 = straight up, clockwise positive) on a circle. */
export function polar(cx: number, cy: number, r: number, angleDeg: number): Point {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.sin(rad), y: cy - r * Math.cos(rad) };
}
/** Ticks every MINOR_STEP over 0..100 (51 total); every MAJOR_STEP is major (11 total). */
export function buildTicks(cx: number, cy: number, rOuter: number, majorLen: number, minorLen: number): Tick[] {
  const ticks: Tick[] = [];
  for (let value = 0; value <= 100; value += MINOR_STEP) {
    const major = value % MAJOR_STEP === 0;
    const angle = needleAngle(value);
    ticks.push({
      value, major, angle,
      outer: polar(cx, cy, rOuter, angle),
      inner: polar(cx, cy, rOuter - (major ? majorLen : minorLen), angle),
    });
  }
  return ticks;
}
/** SVG arc path between two gauge values (0..100) on a circle; always the short sweep, clockwise. */
export function arcPath(cx: number, cy: number, r: number, fromValue: number, toValue: number): string {
  const a0 = needleAngle(fromValue);
  const a1 = needleAngle(toValue);
  const p0 = polar(cx, cy, r, a0);
  const p1 = polar(cx, cy, r, a1);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M ${p0.x.toFixed(3)} ${p0.y.toFixed(3)} A ${r} ${r} 0 ${large} 1 ${p1.x.toFixed(3)} ${p1.y.toFixed(3)}`;
}
/** Damped ease-out with slight overshoot; t in [0,1] -> progress, 0 at t=0 and 1 at t=1. */
export function sweepProgress(t: number): number {
  const c = Math.min(1, Math.max(0, t)) - 1;
  const k = 1.2;
  return 1 + (k + 1) * c * c * c + k * c * c;
}
export const SWEEP_MS = 600;
export const DIAL_SPAN_DEG = GAUGE_MAX_ANGLE_DEG - GAUGE_MIN_ANGLE_DEG;
