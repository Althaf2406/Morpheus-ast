// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import { BottomSheet } from "../BottomSheet.tsx";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
describe("BottomSheet --sheet-h", () => {
  it("is published while expanded and removed when collapsed", () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    act(() => root.render(<BottomSheet panels={[{ id: "a", label: "A", content: "x" }]} />));
    const tab = container.querySelector<HTMLButtonElement>("[role=tab]");
    const read = (): string => document.documentElement.style.getPropertyValue("--sheet-h");
    expect(read()).toBe("");
    act(() => tab?.click());
    expect(read()).toContain("50vh");
    act(() => tab?.click());
    expect(read()).toBe("");
    act(() => root.unmount());
    container.remove();
  });
});
