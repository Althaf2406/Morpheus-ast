// @vitest-environment jsdom
/**
 * Property 7: An Error_Boundary always shows a named, recoverable fallback.
 *
 * **Validates: Requirements 5.2, 5.4, 5.5**
 */
import { act, createElement } from "react";
import type { ReactElement } from "react";
import { createRoot } from "react-dom/client";
import * as fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ErrorBoundary } from "../ErrorBoundary";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// --- Harness ---
interface Mounted {
  readonly container: HTMLDivElement;
  readonly unmount: () => void;
}

function mount(ui: ReactElement): Mounted {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(ui));
  return {
    container,
    unmount: () => {
      act(() => root.unmount());
      container.remove();
    },
  };
}

function makeChild(state: { fail: boolean }, message: string) {
  return function Child(): ReactElement {
    if (state.fail) throw new Error(message);
    return createElement("span", { "data-testid": "child" }, "child-ok");
  };
}

function retryButton(container: HTMLElement): HTMLButtonElement {
  const button = container.querySelector("button");
  if (button === null) throw new Error("retry button missing");
  return button;
}

let errorSpy: ReturnType<typeof vi.spyOn>;
const swallow = (event: ErrorEvent): void => event.preventDefault();

beforeEach(() => {
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
  window.addEventListener("error", swallow);
});

afterEach(() => {
  window.removeEventListener("error", swallow);
  errorSpy.mockRestore();
});

// --- Property 7 ---
describe("ErrorBoundary property", () => {
  it("shows region name and retry, logs message + stack, and retry re-attempts children", () => {
    const text = fc.stringOf(fc.constantFrom(..."abcXYZ019-".split("")), { minLength: 1, maxLength: 20 });
    fc.assert(
      fc.property(text, text, (region, message) => {
        errorSpy.mockClear();
        const state = { fail: true };
        const Child = makeChild(state, message);
        const m = mount(createElement(ErrorBoundary, { region }, createElement(Child)));
        try {
          expect(m.container.querySelector('[role="alert"]')?.textContent).toContain(region);
          expect(m.container.querySelector("[data-testid=child]")).toBeNull();
          const logged = errorSpy.mock.calls.some(
            (args) => args[0] === message && typeof args[1] === "string",
          );
          expect(logged).toBe(true);

          state.fail = false;
          act(() => retryButton(m.container).click());
          expect(m.container.querySelector("[data-testid=child]")?.textContent).toBe("child-ok");
          expect(m.container.querySelector('[role="alert"]')).toBeNull();
        } finally {
          m.unmount();
        }
      }),
      { numRuns: 100 },
    );
  });
});

// --- Unit tests ---
describe("ErrorBoundary retry", () => {
  it("renders children when nothing throws", () => {
    const Child = makeChild({ fail: false }, "x");
    const m = mount(createElement(ErrorBoundary, { region: "scene" }, createElement(Child)));
    expect(m.container.textContent).toBe("child-ok");
    m.unmount();
  });

  it("remounts children on retry and keeps the fallback if they throw again", () => {
    const state = { fail: true };
    const Child = makeChild(state, "boom");
    const m = mount(createElement(ErrorBoundary, { region: "panels" }, createElement(Child)));
    act(() => retryButton(m.container).click());
    expect(m.container.textContent).toContain("panels failed to render.");
    state.fail = false;
    act(() => retryButton(m.container).click());
    expect(m.container.textContent).toBe("child-ok");
    m.unmount();
  });

  it("invokes onSceneError once per caught error and logs only to the console", () => {
    const onSceneError = vi.fn();
    const Child = makeChild({ fail: true }, "gl broke");
    const m = mount(createElement(ErrorBoundary, { region: "scene", onSceneError }, createElement(Child)));
    expect(onSceneError).toHaveBeenCalledTimes(1);
    expect(errorSpy.mock.calls.some((args) => args[0] === "gl broke")).toBe(true);
    m.unmount();
  });
});
