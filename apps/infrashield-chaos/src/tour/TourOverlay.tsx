import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
import { placeCard } from "./placement.ts";
import type { CardSize, TargetRect } from "./placement.ts";
import { TOUR_STEPS } from "./tourSteps.ts";
import type { TourState } from "./tourState.ts";
import { Panel } from "../design/components/Panel";
import "../design/controls.css";
import "./tour.css";

// --- Types ---
interface Props {
  readonly state: TourState;
  readonly onNext: () => void;
  readonly onBack: () => void;
  readonly onSkip: () => void;
}

type Box = TargetRect;

const PAD = 6;
const CARD_W = 320;
const CARD_H = 200;

// --- Target lookup ---
/** Bounding box of the target when it exists and intersects the viewport, else null. */
function measure(selector: string): Box | null {
  const el = document.querySelector(selector);
  if (el === null) return null;
  const r = el.getBoundingClientRect();
  const onScreen = r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0
    && r.top < window.innerHeight && r.left < window.innerWidth;
  return onScreen ? { top: r.top, left: r.left, width: r.width, height: r.height } : null;
}

function spotlightStyle(b: Box): CSSProperties {
  return { top: b.top - PAD, left: b.left - PAD, width: b.width + PAD * 2, height: b.height + PAD * 2 };
}

/** Viewport-safe card position: below, above, beside the target, or centered; always inside a 16px margin. */
function anchoredStyle(b: Box, card: CardSize): CSSProperties {
  const p = placeCard(b, { width: window.innerWidth, height: window.innerHeight }, card);
  return { left: p.left, top: p.top };
}
// --- Component ---
/** Portal overlay: Spotlight plus anchored card, or a Centered_Card when the target is missing. */
export function TourOverlay({ state, onNext, onBack, onSkip }: Props) {
  const step = TOUR_STEPS[state.step - 1];
  const [box, setBox] = useState<Box | null>(null);
  const [card, setCard] = useState<CardSize>({ width: CARD_W, height: CARD_H });
  const cardRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!state.visible) return;
    const update = () => setBox(measure(step.targetSelector));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [state.visible, step.targetSelector]);

  useLayoutEffect(() => {
    const el = cardRef.current;
    if (el === null) return;
    const next = { width: el.offsetWidth, height: el.offsetHeight };
    setCard((prev) => (prev.width === next.width && prev.height === next.height ? prev : next));
  }, [state.visible, state.step, box]);
  useEffect(() => {
    if (state.visible) document.getElementById("tour-next")?.focus();
  }, [state.visible, state.step]);

  if (!state.visible) return null;
  const cardStyle = box === null ? undefined : anchoredStyle(box, card);
  return createPortal(
    <div className="tour-root">
      {box !== null && <div className="tour-spotlight" data-testid="tour-spotlight" style={spotlightStyle(box)} />}
      <div
        className={box === null ? "tour-card tour-card-centered" : "tour-card"}
        ref={cardRef}
        role="dialog"
        aria-label={`Tour: ${step.title}`}
        style={cardStyle}
      >
        <Panel idTag="PNL-06 // TOUR">
          <div className="tour-indicator">{state.step} / 3</div>
          <h2 className="tour-title">{step.title}</h2>
          <p className="tour-text">{step.text}</p>
          <div className="tour-actions">
            <button type="button" className="is-control is-push tour-btn tour-skip" onClick={onSkip}>Skip</button>
            {state.step > 1 && <button type="button" className="is-control is-push tour-btn" onClick={onBack}>Back</button>}
            <button id="tour-next" type="button" className="is-control is-push tour-btn tour-primary" onClick={onNext}>
              {state.step === 3 ? "Done" : "Next"}
            </button>
          </div>
        </Panel>
      </div>
    </div>,
    document.body,
  );
}
