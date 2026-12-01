// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import * as fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import { cssFiles, read, stripComments } from "./staticFiles";
/**
 * Feature: landing-core-story, Property 15: Every section heading and interactive element follows
 * global layout and focus rules
 *
 * Validates: Requirements 5.5, 7.5, 11.3, 12.3
 */
interface Rule {
  readonly selector: string;
  readonly body: string;
}
const rules: readonly Rule[] = cssFiles.flatMap((file) =>
  Array.from(stripComments(read(file)).matchAll(/([^{}]+)\{([^{}]*)\}/g)).flatMap((m) =>
    (m[1] ?? "").split(",").map((selector) => ({ selector: selector.trim(), body: m[2] ?? "" })),
  ),
);
const INTERACTIVE = "a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex='-1'])";
const FOCUS_PSEUDO = /:focus-visible|:focus(?![\w-])/g;
function matches(el: Element, selector: string): boolean {
  try {
    return el.matches(selector);
  } catch {
    return false;
  }
}
/** Rules whose selector (ignoring focus pseudo-classes) matches `el`; focus rules only when `focus`. */
function rulesFor(el: Element, focus: boolean): Rule[] {
  return rules.filter((r) => {
    const isFocus = FOCUS_PSEUDO.test(r.selector);
    FOCUS_PSEUDO.lastIndex = 0;
    if (isFocus !== focus || r.selector.includes("::")) return false;
    return matches(el, r.selector.replace(FOCUS_PSEUDO, "") || "*");
  });
}
const misaligned = (el: Element): string[] => {
  const chain: Element[] = [];
  for (let n: Element | null = el; n !== null; n = n.parentElement) chain.push(n);
  return chain.flatMap((node) =>
    rulesFor(node, false).flatMap((r) => {
      const v = /(?<![\w-])text-align\s*:\s*([^;]+)/.exec(r.body)?.[1]?.trim();
      return v !== undefined && v !== "left" && v !== "start" ? [`${r.selector} { text-align: ${v} }`] : [];
    }),
  );
};
const hasFocusStyle = (el: Element): boolean =>
  rulesFor(el, true).some((r) => /outline(?:-color)?\s*:[^;]*var\(--focus\)/.test(r.body));
beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
function pageFor(reduced: boolean): HTMLElement {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query.includes("prefers-reduced-motion"),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  return render(<App />).container;
}
describe.each([false, true])("Property 15 (reduced motion: %s)", (reduced) => {
  it("has one h1 and never skips a heading level", () => {
    const levels = Array.from(pageFor(reduced).querySelectorAll("h1,h2,h3,h4,h5,h6"), (h) => Number(h.tagName[1]));
    expect(levels.filter((l) => l === 1)).toHaveLength(1);
    levels.reduce((max, l) => {
      expect(l).toBeLessThanOrEqual(max + 1);
      return Math.max(max, l);
    }, 0);
  });
  it("every h1 and h2, and every ancestor, is left-aligned", () => {
    const headings = Array.from(pageFor(reduced).querySelectorAll("h1, h2"));
    expect(headings.length).toBeGreaterThan(4);
    fc.assert(
      fc.property(fc.constantFrom(...headings), (h) => {
        expect(rulesFor(h, false).length).toBeGreaterThan(0);
        expect({ heading: h.textContent, bad: misaligned(h) }).toEqual({ heading: h.textContent, bad: [] });
      }),
      { numRuns: 100 },
    );
  });
  it("every interactive element has an outline in the --focus token and none removes it", () => {
    const items = Array.from(pageFor(reduced).querySelectorAll(INTERACTIVE));
    expect(items.length).toBeGreaterThan(8);
    fc.assert(
      fc.property(fc.constantFrom(...items), (el) => {
        const label = `${el.tagName.toLowerCase()} ${el.getAttribute("class") ?? ""} ${el.textContent?.slice(0, 30) ?? ""}`;
        expect({ el: label, ok: hasFocusStyle(el) }).toEqual({ el: label, ok: true });
        const removed = rulesFor(el, true).filter((r) => /outline\s*:\s*(none|0)\b/.test(r.body));
        expect({ el: label, removed: removed.map((r) => r.selector) }).toEqual({ el: label, removed: [] });
      }),
      { numRuns: 100 },
    );
  });
  it("includes the Pause_Control exactly when motion is allowed", () => {
    const pause = pageFor(reduced).querySelectorAll("button.pause-control");
    expect(pause).toHaveLength(reduced ? 0 : 2);
  });
});
