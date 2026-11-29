/**
 * Property-based test: reduced motion suppresses LED blink and the safety-cover hinge.
 *
 * **Feature: infrashield-visual-world, Property 5: Reduced motion suppresses LED blink and the safety-cover hinge**
 * **Validates: Requirements 5.14**
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as fc from "fast-check";
import { afterEach, describe, expect, it } from "vitest";
import { GuardedSwitch } from "../GuardedSwitch.tsx";
import { GUARDED_SWITCH_STATES } from "../guardedSwitchMachine.ts";
import { effectiveLedState, ledClassName } from "../ledClassName.ts";
import type { LedState, LedTone } from "../ledClassName.ts";

const css = readFileSync(fileURLToPath(new URL("../guardedSwitch.css", import.meta.url)), "utf8");

const ledStates: readonly LedState[] = ["off", "steady", "blinking"];
const ledTones: readonly LedTone[] = ["safe", "caution", "danger"];

function renderSwitchWithMotion(reduced: boolean): string {
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { matchMedia: () => ({ matches: reduced }) },
  });
  return renderToStaticMarkup(
    createElement(GuardedSwitch, { label: "INJECT", ariaLabel: "Inject fault", onFire: () => undefined }),
  );
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, "window");
});

describe("Property 5: Reduced motion suppresses LED blink and the safety-cover hinge", () => {
  it("ledClassName never yields the blinking class under reduced motion, and keeps other states", () => {
    fc.assert(
      fc.property(fc.constantFrom(...ledStates), fc.constantFrom(...ledTones), (state, tone) => {
        const reduced = ledClassName(state, true, tone);
        expect(reduced).not.toContain("is-led--blinking");
        expect(reduced).toContain(`is-led--${tone}`);
        expect(effectiveLedState(state, true)).toBe(state === "blinking" ? "steady" : state);
        // Without reduced motion the requested state is preserved.
        expect(ledClassName(state, false, tone)).toContain(`is-led--${state}`);
      }),
      { numRuns: 100 },
    );
  });

  it("the cover has no hinge transition class-wise under reduced motion, for every guard state", () => {
    fc.assert(
      fc.property(fc.constantFrom(...GUARDED_SWITCH_STATES), fc.boolean(), (state, reduced) => {
        const html = renderSwitchWithMotion(reduced);
        expect(html.includes("is-switch--reduced")).toBe(reduced);
        // CSS: the reduced modifier removes the transition, and the end position for
        // the state comes from the data-state selector alone (no animation keyframes).
        expect(css).toMatch(/\.is-switch--reduced \.is-switch__cover\s*{\s*transition:\s*none;\s*}/);
        expect(css).toMatch(
          /@media \(prefers-reduced-motion: reduce\)\s*{\s*\.is-switch__cover\s*{\s*transition:\s*none;\s*}\s*}/,
        );
        expect(css).not.toMatch(/animation|@keyframes/);
        if (state !== "closed") {
          expect(css).toContain(`.is-switch[data-state="${state}"] .is-switch__cover`);
        }
      }),
      { numRuns: 100 },
    );
  });
});
