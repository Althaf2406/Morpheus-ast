// @vitest-environment jsdom
/**
 * Render tests for FallbackView.
 * **Validates: Requirements 3.4, 3.5, 3.6, 3.7, 3.8, 3.9**
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SecurityScanResult } from "../../../../../../packages/morpheus-ast-core/src/contracts.js";
import { CLI_COMMAND, FallbackView } from "../FallbackView.tsx";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function finding(id: string): SecurityScanResult {
  return {
    findingId: id, severity: "HIGH", category: "VULNERABILITY", title: "rule-" + id,
    description: "", filePath: "a.ts", functionId: null, sourceScanner: "INTERNAL",
    cweId: null, cvssScore: null,
    range: { filePath: "src/" + id + ".ts", startLine: 7, startColumn: 0, endLine: 7, endColumn: 1, startIndex: 0, endIndex: 1 },
  };
}

let container: HTMLDivElement;
let root: Root;
const onOpenLoad = vi.fn();
const onSceneReady = vi.fn();

function show(findings: readonly SecurityScanResult[], unrestorable = false): void {
  act(() => {
    root.render(
      <FallbackView
        findings={findings} unrestorable={unrestorable} loaded={false} onReload={() => undefined}
        onOpenLoad={onOpenLoad} onBackToSample={() => undefined} onSceneReady={onSceneReady}
      />,
    );
  });
}

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  onOpenLoad.mockClear();
  onSceneReady.mockClear();
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("FallbackView", () => {
  it("shows 'No findings' for zero findings", () => {
    show([]);
    expect(container.textContent).toContain("No findings");
    expect(container.querySelectorAll("li")).toHaveLength(0);
  });

  it("shows one row for one finding", () => {
    show([finding("a")]);
    const items = container.querySelectorAll("li");
    expect(items).toHaveLength(1);
    expect(items[0]?.textContent).toContain("rule-a");
    expect(items[0]?.textContent).toContain("src/a.ts:7");
    expect(container.textContent).not.toContain("No findings");
  });

  it("shows a row per finding for many findings", () => {
    show([finding("a"), finding("b"), finding("c")]);
    expect(container.querySelectorAll("li")).toHaveLength(3);
  });

  it("renders World_Links, CLI_Command with copy button and the load trigger", () => {
    show([]);
    const links = Array.from(container.querySelectorAll("a")).map((a) => a.getAttribute("aria-label"));
    expect(links).toEqual(["Switch world", "Hub"]);
    expect(container.querySelector("code")?.textContent).toBe(CLI_COMMAND);
    const buttons = Array.from(container.querySelectorAll("button"));
    expect(buttons.some((b) => b.textContent === "Copy")).toBe(true);
    const load = buttons.find((b) => b.textContent === "Load your code");
    expect(load).toBeDefined();
    act(() => load?.click());
    expect(onOpenLoad).toHaveBeenCalledTimes(1);
  });

  it("shows the unrestorable banner only when set, and emits scene-ready", () => {
    show([]);
    expect(container.querySelector("[role=alert]")).toBeNull();
    show([], true);
    expect(container.querySelector("[role=alert]")?.textContent).toContain("Reload");
    expect(onSceneReady).toHaveBeenCalled();
  });
  it("shows the themed title, a Reload button and findings grouped by severity", () => {
    const low = { ...finding("l"), severity: "LOW" as const };
    const critical = { ...finding("c"), severity: "CRITICAL" as const };
    show([low, critical]);
    expect(container.querySelector("h1")?.textContent).toBe("The crypt cannot be rendered on this device");
    expect(Array.from(container.querySelectorAll("button")).some((b) => b.textContent === "Reload")).toBe(true);
    const lists = Array.from(container.querySelectorAll("ul")).map((ul) => ul.getAttribute("aria-label"));
    expect(lists).toEqual(["CRITICAL findings", "LOW findings"]);
  });
});
