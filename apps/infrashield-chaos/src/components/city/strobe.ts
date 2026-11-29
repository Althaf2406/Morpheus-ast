import { PALETTE } from "../../design/tokens.ts";

// --- Constants ---
const EDGE_WIDTH_PX = 28;

/** One short red pulse over progress (0..1). 0 at both ends, so the Reduced_Motion end state shows nothing. */
export function strobeOpacity(progress: number): number {
  if (!Number.isFinite(progress) || progress <= 0 || progress >= 1) return 0;
  return Math.sin(Math.PI * progress);
}

export interface Strobe {
  readonly element: HTMLDivElement;
  /** progress is PhaseState.strobeProgress. */
  update(progress: number): void;
  dispose(): void;
}

/** A click-through screen-edge overlay: a hard-edged --danger inset frame (no blur). */
export function createStrobe(parent: HTMLElement): Strobe {
  const element = parent.ownerDocument.createElement("div");
  element.setAttribute("aria-hidden", "true");
  element.dataset.testid = "fault-strobe";
  element.style.cssText = [
    "position:fixed",
    "inset:0",
    "pointer-events:none",
    "opacity:0",
    `box-shadow:inset 0 0 0 ${EDGE_WIDTH_PX}px ${PALETTE.danger}`,
  ].join(";");
  parent.appendChild(element);
  return {
    element,
    update(progress) {
      element.style.opacity = String(strobeOpacity(progress));
    },
    dispose() {
      element.remove();
    },
  };
}
