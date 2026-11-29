import { useState, type JSX } from "react";
import "../controls.css";
import { ledClassName, readReducedMotion, type LedState, type LedTone } from "./ledClassName";

export { ledClassName, type LedState, type LedTone } from "./ledClassName";

export interface LedProps {
  readonly state: LedState;
  readonly tone?: LedTone;
  /** Accessible text for the LED state; the LED is decorative when omitted. */
  readonly label?: string;
  /** Overrides the detected prefers-reduced-motion preference. */
  readonly reducedMotion?: boolean;
}

export function Led({ state, tone = "safe", label, reducedMotion }: LedProps): JSX.Element {
  const [detected] = useState(readReducedMotion);
  const className = ledClassName(state, reducedMotion ?? detected, tone);
  if (label === undefined) return <span className={className} aria-hidden="true" />;
  return <span className={className} role="img" aria-label={label} />;
}
