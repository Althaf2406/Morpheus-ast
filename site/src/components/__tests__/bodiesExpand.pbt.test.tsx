import { act, cleanup, fireEvent, render } from "@testing-library/react";
import * as fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import css from "../bodiesSection.css?raw";
import { BodiesSection } from "../BodiesSection";
import { installMotionMocks } from "./ioMock";
/**
 * Feature: landing-core-story, Property 6: Hover or focus on one Body_Video expands only that one
 *
 * Validates: Requirements 8.3
 */
type World = "necro" | "infra";
const WORLDS: readonly World[] = ["necro", "infra"];
const NUM_RUNS = 100;
const BASE_GROW = 1;
/** Reads the grow factor a half gets from the stylesheet when the row carries `expanded`. */
function growFor(half: World, expanded: string | null): number {
  const selector = `.bodies-row[data-expanded="${half}"] .bodies-half--${half}`;
  const rule = Array.from(css.matchAll(/([^{}]+)\{([^{}]*)\}/g)).find(
    (m) => (m[1] ?? "").split(",").some((part) => part.trim() === selector),
  );
  const grow = /flex-grow:\s*([\d.]+)/.exec(rule?.[2] ?? "");
  return expanded === half && grow !== null ? Number(grow[1]) : BASE_GROW;
}
beforeEach(() => {
  installMotionMocks(false);
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
describe("Property 6: hover or focus expands only the active Body_Video", () => {
  it("the stylesheet gives the expanded half 1.35 and every other half 1", () => {
    expect(growFor("necro", "necro")).toBe(1.35);
    expect(growFor("infra", "infra")).toBe(1.35);
    expect(growFor("necro", "infra")).toBe(1);
    expect(growFor("infra", "necro")).toBe(1);
    expect(growFor("necro", null)).toBe(1);
  });
  it("activating a trigger on one video expands it alone; removing it restores both", () => {
    fc.assert(
      fc.property(fc.constantFrom(...WORLDS), fc.constantFrom("hover", "focus"), (world, trigger) => {
        const { container, unmount } = render(<BodiesSection />);
        const row = container.querySelector(".bodies-row") as HTMLElement;
        const half = container.querySelector(`.bodies-half--${world}`) as HTMLElement;
        const button = half.querySelector("button") as HTMLButtonElement;
        const grows = (): number[] => WORLDS.map((w) => growFor(w, row.getAttribute("data-expanded")));
        expect(grows()).toEqual([1, 1]);
        if (trigger === "hover") fireEvent.mouseEnter(half);
        else act(() => button.focus());
        expect(row.getAttribute("data-expanded")).toBe(world);
        expect(grows()).toEqual(WORLDS.map((w) => (w === world ? 1.35 : 1)));
        if (trigger === "hover") fireEvent.mouseLeave(half);
        else act(() => button.blur());
        expect(row.hasAttribute("data-expanded")).toBe(false);
        expect(grows()).toEqual([1, 1]);
        unmount();
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
