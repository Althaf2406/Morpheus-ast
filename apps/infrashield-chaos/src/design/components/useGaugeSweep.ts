import { useEffect, useRef, useState } from "react";
import { readReducedMotion } from "./ledClassName";
import { SWEEP_MS, sweepProgress } from "./gaugeTicks.ts";
/**
 * Angle shown on screen. Equals `target` on first render and whenever reduced motion is on;
 * otherwise eases from the previous angle to `target` over SWEEP_MS via requestAnimationFrame.
 */
export function useGaugeSweep(target: number, reducedMotion?: boolean): number {
  const [shown, setShown] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    const reduced = reducedMotion ?? readReducedMotion();
    const from = current.current;
    if (reduced || from === target || typeof requestAnimationFrame !== "function") {
      current.current = target;
      setShown(target);
      return undefined;
    }
    const start = performance.now();
    let id = 0;
    const step = (now: number): void => {
      const t = (now - start) / SWEEP_MS;
      const next = t >= 1 ? target : from + (target - from) * sweepProgress(t);
      current.current = next;
      setShown(next);
      if (t < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [target, reducedMotion]);
  return shown;
}
