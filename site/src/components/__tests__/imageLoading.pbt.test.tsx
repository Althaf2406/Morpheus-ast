import { afterEach, describe, it } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import * as fc from "fast-check";
import { App } from "../../App";
import { HALVES } from "../Hero";

afterEach(cleanup);

type Action = "enter" | "leave" | "focus" | "blur";

interface Step {
  readonly half: number;
  readonly action: Action;
}

const stepArb: fc.Arbitrary<Step> = fc.record({
  half: fc.integer({ min: 0, max: HALVES.length - 1 }),
  action: fc.constantFrom<Action>("enter", "leave", "focus", "blur"),
});

function apply(target: Element, action: Action): void {
  if (action === "enter") fireEvent.pointerEnter(target);
  else if (action === "leave") fireEvent.pointerLeave(target);
  else if (action === "focus") fireEvent.focus(target);
  else fireEvent.blur(target);
}

/** Returns a list of fold-position violations; empty means the property holds. */
function loadingProblems(container: HTMLElement): string[] {
  const problems: string[] = [];
  const hero = container.querySelector("header.hero");
  if (hero === null) return ["hero not found"];
  const images = Array.from(container.querySelectorAll<HTMLImageElement>("img"));
  const heroImages = images.filter((img) => hero.contains(img));
  if (heroImages.length === 0) problems.push("hero has no images");
  images.forEach((img, index) => {
    const loading = img.getAttribute("loading");
    if (hero.contains(img)) {
      if (img.getAttribute("fetchpriority") !== "high") {
        problems.push(`hero image ${index}: fetchpriority is not "high"`);
      }
      if (loading === "lazy") problems.push(`hero image ${index}: loading="lazy"`);
    } else if (loading !== "lazy") {
      problems.push(`below-fold image ${index}: loading is not "lazy"`);
    }
  });
  return problems;
}

describe("Image loading attributes", () => {
  // Feature: landing-two-worlds, Property 9: Image loading attributes always match fold position
  // **Validates: Requirements 9.8**
  it("Feature: landing-two-worlds, Property 9: Image loading attributes always match fold position", () => {
    fc.assert(
      fc.property(fc.array(stepArb, { maxLength: 20 }), (steps) => {
        const { container, unmount } = render(<App />);
        try {
          if (loadingProblems(container).length > 0) return false;
          const halves = Array.from(container.querySelectorAll("header.hero article"));
          for (const step of steps) {
            const target = halves[step.half];
            if (target === undefined) return false;
            apply(target, step.action);
            if (loadingProblems(container).length > 0) return false;
          }
          return true;
        } finally {
          unmount();
        }
      }),
      { numRuns: 100 },
    );
  });
});
