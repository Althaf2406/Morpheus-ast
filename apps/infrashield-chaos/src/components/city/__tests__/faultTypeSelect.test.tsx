// @vitest-environment jsdom
/**
 * Render tests for FaultTypeSelect.
 *
 * **Validates: Requirements 4.1**
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FaultType } from "../../../adapter";
import { FaultTypeSelect } from "../FaultTypeSelect.tsx";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// --- Helpers ---
let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("FaultTypeSelect", () => {
  it("lists exactly the four fault types in order", () => {
    act(() => root.render(<FaultTypeSelect value="LATENCY" onChange={() => undefined} />));
    const group = container.querySelector('[role="radiogroup"]');
    expect(group?.getAttribute("aria-label")).toBe("Fault type");
    const options = Array.from(container.querySelectorAll('[role="radio"]')).map((o) => o.textContent);
    expect(options).toEqual(["LATENCY", "NETWORK", "PAYLOAD", "EXCEPTION"]);
    const radios = Array.from(container.querySelectorAll('[role="radio"]'));
    const names = radios.map((o) => o.getAttribute("aria-label"));
    expect(names).toEqual(["LATENCY", "NETWORK_FAILURE", "EXTREME_PAYLOAD", "UNCAUGHT_EXCEPTION"]);
    expect(radios.map((o) => o.getAttribute("title"))).toEqual(names);
    const checked = container.querySelectorAll('[role="radio"][aria-checked="true"]');
    expect(checked).toHaveLength(1);
    expect(checked[0]?.getAttribute("aria-label")).toBe("LATENCY");
  });

  it("fires onChange with the chosen value", () => {
    const onChange = vi.fn<(next: FaultType) => void>();
    act(() => root.render(<FaultTypeSelect value="LATENCY" onChange={onChange} />));
    const radio = Array.from(container.querySelectorAll<HTMLButtonElement>('[role="radio"]')).find(
      (r) => r.getAttribute("aria-label") === "EXTREME_PAYLOAD",
    );
    expect(radio).toBeDefined();
    if (radio === undefined) return;
    act(() => radio.click());
    expect(onChange).toHaveBeenCalledWith("EXTREME_PAYLOAD");
  });

  it("moves selection with arrow keys", () => {
    const onChange = vi.fn<(next: FaultType) => void>();
    act(() => root.render(<FaultTypeSelect value="LATENCY" onChange={onChange} />));
    const current = container.querySelector<HTMLButtonElement>('[role="radio"][aria-checked="true"]');
    expect(current).not.toBeNull();
    act(() => {
      current?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    });
    expect(onChange).toHaveBeenCalledWith("NETWORK_FAILURE");
  });
});
