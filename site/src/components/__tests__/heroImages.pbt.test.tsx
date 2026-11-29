import { afterEach, describe, it } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import * as fc from "fast-check";
import { HALVES, Hero } from "../Hero";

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

function isPositiveInteger(value: string | null): boolean {
  return value !== null && /^[0-9]+$/.test(value) && Number(value) > 0;
}

function describeImageProblems(images: readonly HTMLImageElement[]): string[] {
  const problems: string[] = [];
  if (images.length !== HALVES.length) {
    problems.push(`expected ${HALVES.length} images, found ${images.length}`);
  }
  images.forEach((img, index) => {
    const alt = img.getAttribute("alt");
    if (alt === null || alt.trim() === "") problems.push(`image ${index}: empty alt`);
    if (!isPositiveInteger(img.getAttribute("width"))) problems.push(`image ${index}: bad width`);
    if (!isPositiveInteger(img.getAttribute("height"))) problems.push(`image ${index}: bad height`);
  });
  return problems;
}

describe("Hero preview images", () => {
  // Feature: landing-two-worlds, Property 1: Preview images are always properly described and sized
  // **Validates: Requirements 2.9**
  it("Feature: landing-two-worlds, Property 1: Preview images are always properly described and sized", () => {
    fc.assert(
      fc.property(fc.array(stepArb, { maxLength: 20 }), (steps) => {
        const { container, unmount } = render(<Hero />);
        try {
          const halves = Array.from(container.querySelectorAll("header.hero article"));
          const read = (): HTMLImageElement[] =>
            Array.from(container.querySelectorAll<HTMLImageElement>("header.hero img"));
          const initial = describeImageProblems(read());
          if (initial.length > 0) return false;
          for (const step of steps) {
            const target = halves[step.half];
            if (target === undefined) return false;
            apply(target, step.action);
            if (describeImageProblems(read()).length > 0) return false;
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
