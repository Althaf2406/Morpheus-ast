import { act, cleanup, render } from "@testing-library/react";
import * as fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CliBand } from "../CliBand";
import { CLI_COMMAND } from "../specimenData";
import { fireEntry, installMotionMocks, observers } from "./ioMock";
/**
 * Feature: landing-core-story, Property 9: CLI_Band typed text is always a prefix of the full command
 * Feature: landing-core-story, Property 10: CLI_Band starts typing exactly once regardless of repeated intersection
 *
 * Validates: Requirements 10.1, 10.2, 10.5
 */
const NUM_RUNS = 100;
const PROMPT = "$ ";
beforeEach(() => {
  installMotionMocks(false);
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const visible = (root: HTMLElement): string =>
  (root.querySelector(".cli-band-command > span[aria-hidden='true']")?.textContent ?? "").replace(PROMPT, "");
const hidden = (root: HTMLElement): string => root.querySelector(".cli-band-sr")?.textContent ?? "";
describe("Property 9: typed text is a prefix of the command", () => {
  it("shows CLI_COMMAND.slice(0, n) at every typing step and keeps the full text hidden", () => {
    fc.assert(
      fc.property(fc.integer({ min: 5, max: 120 }), (interval) => {
        observers.length = 0;
        const { container, unmount } = render(<CliBand charIntervalMs={interval} />);
        expect(visible(container)).toBe("");
        fireEntry(0, true);
        for (let n = 0; n <= CLI_COMMAND.length + 3; n += 1) {
          const shown = visible(container);
          expect(shown).toBe(CLI_COMMAND.slice(0, Math.min(n, CLI_COMMAND.length)));
          expect(CLI_COMMAND.startsWith(shown)).toBe(true);
          expect(hidden(container)).toBe(CLI_COMMAND);
          act(() => {
            vi.advanceTimersByTime(interval);
          });
        }
        unmount();
      }),
      { numRuns: NUM_RUNS },
    );
  });
  it("any elapsed time yields a prefix of the command", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 5000 }), (elapsed) => {
        observers.length = 0;
        const { container, unmount } = render(<CliBand charIntervalMs={45} />);
        fireEntry(0, true);
        act(() => {
          vi.advanceTimersByTime(elapsed);
        });
        expect(CLI_COMMAND.startsWith(visible(container))).toBe(true);
        expect(visible(container).length).toBe(Math.min(Math.floor(elapsed / 45), CLI_COMMAND.length));
        expect(hidden(container)).toBe(CLI_COMMAND);
        unmount();
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
describe("Property 10: typing starts exactly once", () => {
  it("starts on the first intersecting entry and never again", () => {
    const entries = fc.array(fc.boolean(), { minLength: 1, maxLength: 20 }).filter((a) => a.includes(true));
    fc.assert(
      fc.property(entries, (seq) => {
        observers.length = 0;
        const { container, unmount } = render(<CliBand charIntervalMs={45} />);
        let started = false;
        for (const on of seq) {
          fireEntry(0, on);
          started = started || on;
          expect(vi.getTimerCount()).toBe(started ? 1 : 0);
          expect(visible(container)).toBe("");
        }
        act(() => {
          vi.advanceTimersByTime(45 * 3);
        });
        const afterThree = visible(container);
        expect(afterThree).toBe(CLI_COMMAND.slice(0, 3));
        for (const on of seq) fireEntry(0, on); // repeated intersection must not restart or reset typing
        expect(visible(container)).toBe(afterThree);
        expect(vi.getTimerCount()).toBe(1);
        unmount();
      }),
      { numRuns: NUM_RUNS },
    );
  });
  it("never starts when no entry intersects", () => {
    fc.assert(
      fc.property(fc.array(fc.constant(false), { maxLength: 10 }), (seq) => {
        observers.length = 0;
        const { container, unmount } = render(<CliBand charIntervalMs={45} />);
        seq.forEach((on) => fireEntry(0, on));
        act(() => {
          vi.advanceTimersByTime(2000);
        });
        expect(visible(container)).toBe("");
        expect(vi.getTimerCount()).toBe(0);
        unmount();
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
