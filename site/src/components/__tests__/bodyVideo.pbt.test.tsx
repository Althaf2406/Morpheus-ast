import { cleanup, fireEvent, render } from "@testing-library/react";
import * as fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BodyVideo } from "../BodyVideo";
import { fireEntry, installMotionMocks, observers } from "./ioMock";
/**
 * Feature: landing-core-story, Property 3: Body_Video play state is a pure function of intersection and pause state
 * Feature: landing-core-story, Property 4: Body_Video defers and recovers source loading only near the viewport
 * Feature: landing-core-story, Property 5: Pause_Control toggling is a round trip
 *
 * Validates: Requirements 6.6, 6.7, 6.8, 7.3, 7.4
 */
type Ev = { readonly kind: "io"; readonly on: boolean } | { readonly kind: "toggle" };
const NUM_RUNS = 100;
const evArb: fc.Arbitrary<Ev> = fc.oneof(
  fc.boolean().map((on): Ev => ({ kind: "io", on })),
  fc.constant<Ev>({ kind: "toggle" }),
);
const evsArb = fc.array(evArb, { maxLength: 25 });
const worldArb = fc.constantFrom<"necro" | "infra">("necro", "infra");
let playing = false;
let loads = 0;
beforeEach(() => {
  installMotionMocks(false);
  playing = false;
  loads = 0;
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() => {
    playing = true;
    return Promise.resolve();
  });
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {
    playing = false;
  });
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {
    loads += 1;
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
interface Model {
  lastIntersecting: boolean;
  userPaused: boolean;
  seenIntersect: boolean;
}
const fresh = (): Model => ({ lastIntersecting: false, userPaused: false, seenIntersect: false });
function apply(m: Model, ev: Ev, button: Element): void {
  if (ev.kind === "io") {
    fireEntry(0, ev.on);
    m.lastIntersecting = ev.on;
    m.seenIntersect = m.seenIntersect || ev.on;
  } else {
    fireEvent.click(button);
    m.userPaused = !m.userPaused;
  }
}
const labelOf = (button: Element): string | null => button.getAttribute("aria-label");
describe("BodyVideo properties", () => {
  it("Property 3: playing iff the latest entry intersects and the visitor has not paused", () => {
    fc.assert(
      fc.property(worldArb, evsArb, (world, evs) => {
        observers.length = 0;
        playing = false;
        const { container, unmount } = render(<BodyVideo world={world} />);
        const button = container.querySelector("button.pause-control") as Element;
        const m = fresh();
        expect(playing).toBe(false);
        for (const ev of evs) {
          apply(m, ev, button);
          expect(playing).toBe(m.lastIntersecting && !m.userPaused);
        }
        unmount();
      }),
      { numRuns: NUM_RUNS },
    );
  });
  it("Property 4: sources attach only after the first intersecting entry, then stay", () => {
    fc.assert(
      fc.property(worldArb, evsArb, (world, evs) => {
        observers.length = 0;
        loads = 0;
        const { container, unmount } = render(<BodyVideo world={world} />);
        const button = container.querySelector("button.pause-control") as Element;
        const m = fresh();
        expect(container.querySelectorAll("source")).toHaveLength(0);
        for (const ev of evs) {
          apply(m, ev, button);
          expect(container.querySelectorAll("source")).toHaveLength(m.seenIntersect ? 2 : 0);
          expect(loads > 0).toBe(m.seenIntersect);
        }
        unmount();
      }),
      { numRuns: NUM_RUNS },
    );
  });
  it("Property 5: two activations restore the play state and the accessible name", () => {
    fc.assert(
      fc.property(worldArb, evsArb, (world, evs) => {
        observers.length = 0;
        const { container, unmount } = render(<BodyVideo world={world} />);
        const button = container.querySelector("button.pause-control") as Element;
        const m = fresh();
        evs.forEach((ev) => apply(m, ev, button));
        const before = { playing, label: labelOf(button) };
        fireEvent.click(button);
        expect(labelOf(button)).toMatch(m.userPaused ? /^Pause / : /^Resume /);
        fireEvent.click(button);
        expect({ playing, label: labelOf(button) }).toEqual(before);
        unmount();
      }),
      { numRuns: NUM_RUNS },
    );
  });
  it("Property 5: from a playing state one activation pauses with a Resume label", () => {
    fc.assert(
      fc.property(worldArb, evsArb, (world, evs) => {
        observers.length = 0;
        const { container, unmount } = render(<BodyVideo world={world} />);
        const button = container.querySelector("button.pause-control") as Element;
        const m = fresh();
        evs.forEach((ev) => apply(m, ev, button));
        fireEntry(0, true);
        if (m.userPaused) fireEvent.click(button);
        expect(playing).toBe(true);
        expect(labelOf(button)).toMatch(/^Pause /);
        fireEvent.click(button);
        expect(playing).toBe(false);
        expect(labelOf(button)).toMatch(/^Resume /);
        unmount();
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
