import { afterEach, describe, it } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import * as fc from "fast-check";
import { App } from "../../App";

afterEach(cleanup);

const INTERACTIVE = "a[href], button, input, select, textarea";

type Trigger = "pointer" | "keyboard";

interface Step {
  readonly half: number;
  readonly trigger: Trigger;
  readonly on: boolean;
}

const stepArb: fc.Arbitrary<Step> = fc.record({
  half: fc.integer({ min: 0, max: 1 }),
  trigger: fc.constantFrom<Trigger>("pointer", "keyboard"),
  on: fc.boolean(),
});

function fire(target: Element, trigger: Trigger, on: boolean): void {
  if (trigger === "pointer") {
    if (on) fireEvent.pointerEnter(target);
    else fireEvent.pointerLeave(target);
  } else if (on) fireEvent.focus(target);
  else fireEvent.blur(target);
}

function halvesOf(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>("header.hero article"));
}

function snapshot(container: HTMLElement): string[] {
  return halvesOf(container).map((half) => half.getAttribute("data-expanded") ?? "");
}

describe("Keyboard operability", () => {
  // Feature: landing-two-worlds, Property 8: Every interactive element stays keyboard-operable
  // **Validates: Requirements 2.4, 2.5, 9.5**
  it("Feature: landing-two-worlds, Property 8: Every interactive element stays keyboard-operable (tabIndex)", () => {
    const { container } = render(<App />);
    const elements = Array.from(container.querySelectorAll<HTMLElement>(INTERACTIVE));
    if (elements.length === 0) throw new Error("no interactive elements rendered");
    fc.assert(
      fc.property(fc.integer({ min: 0, max: elements.length - 1 }), (index) => {
        const element = elements[index];
        return (
          element !== undefined &&
          element.tabIndex !== -1 &&
          element.getAttribute("tabindex") !== "-1"
        );
      }),
      { numRuns: 100 },
    );
  });

  // Feature: landing-two-worlds, Property 8: Every interactive element stays keyboard-operable
  // **Validates: Requirements 2.4, 2.5, 9.5**
  it("Feature: landing-two-worlds, Property 8: Every interactive element stays keyboard-operable (focus equals hover)", () => {
    fc.assert(
      fc.property(fc.array(stepArb, { minLength: 1, maxLength: 12 }), (steps) => {
        const pointerApp = render(<App />);
        const keyboardApp = render(<App />);
        try {
          const pointerHalves = halvesOf(pointerApp.container);
          const keyboardHalves = halvesOf(keyboardApp.container);
          if (pointerHalves.length !== 2 || keyboardHalves.length !== 2) return false;
          for (const step of steps) {
            const p = pointerHalves[step.half];
            const k = keyboardHalves[step.half];
            if (p === undefined || k === undefined) return false;
            fire(p, "pointer", step.on);
            fire(k, "keyboard", step.on);
            const a = snapshot(pointerApp.container);
            const b = snapshot(keyboardApp.container);
            if (a.join("|") !== b.join("|")) return false;
          }
          return true;
        } finally {
          pointerApp.unmount();
          keyboardApp.unmount();
        }
      }),
      { numRuns: 100 },
    );
  });
});
