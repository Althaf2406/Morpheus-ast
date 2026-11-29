// --- Pure LED class mapping ---

export type LedState = "off" | "steady" | "blinking";
export type LedTone = "safe" | "caution" | "danger";

/** Blinking falls back to steady under Reduced_Motion; other states are unchanged. */
export function effectiveLedState(state: LedState, reducedMotion: boolean): LedState {
  return state === "blinking" && reducedMotion ? "steady" : state;
}

/** Class list for an LED; the only element class that carries a glow halo. */
export function ledClassName(state: LedState, reducedMotion: boolean, tone: LedTone = "safe"): string {
  return `is-led is-led--${effectiveLedState(state, reducedMotion)} is-led--${tone}`;
}

/** Reads the user's reduced-motion preference; false where matchMedia is unavailable. */
export function readReducedMotion(): boolean {
  return typeof window !== "undefined"
    && typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
