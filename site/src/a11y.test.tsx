// @vitest-environment jsdom
/**
 * Accessibility: the landing page passes axe-core WCAG 2 A/AA rules that run in jsdom
 * (no serious or critical violations) in the default and reduced-motion states.
 * Color contrast is covered by contrast.pbt.test.ts.
 */
import axe from "axe-core";
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

/** IntersectionObserver that never fires, so the CLI typing effect stays idle during axe runs. */
class IdleObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

function mockMatchMedia(reduced: boolean): void {
  vi.stubGlobal("matchMedia", (query: string): MediaQueryList => ({
    matches: reduced && query.includes("prefers-reduced-motion"),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

async function seriousViolations(): Promise<string[]> {
  const { container } = render(<App />);
  const results = await axe.run(container, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] },
    rules: { "color-contrast": { enabled: false }, region: { enabled: false } },
  });
  return results.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", IdleObserver);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Landing page accessibility", () => {
  it("has no serious or critical axe violations in the default state (WCAG 2 A/AA)", async () => {
    mockMatchMedia(false);
    expect(await seriousViolations()).toEqual([]);
  });

  it("has no serious or critical axe violations under reduced motion (WCAG 2 A/AA)", async () => {
    mockMatchMedia(true);
    expect(await seriousViolations()).toEqual([]);
  });
});
