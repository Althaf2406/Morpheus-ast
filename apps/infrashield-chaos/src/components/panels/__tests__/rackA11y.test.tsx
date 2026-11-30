// @vitest-environment jsdom
/**
 * Accessibility: the Instrument Rack passes axe-core WCAG 2 A/AA rules that run in jsdom
 * (no serious or critical violations) and is a focusable, labeled region because it scrolls.
 */
import axe from "axe-core";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CyberCityLayout, SREDashboardData } from "../../../adapter.ts";
import { SREDashboardPanel, type DashboardAdapter } from "../SREDashboardPanel.tsx";
import { FAULT, NODES } from "./panelFixtures.ts";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const LAYOUT: CyberCityLayout = {
  nodes: NODES, edges: [], activeBlastRadius: null, activeFault: null, securityFindings: [],
};
const DASHBOARD: SREDashboardData = {
  totalFunctions: 2, totalEdges: 1, totalCircularDeps: 0, avgComplexity: 3, maxComplexity: 3,
  criticalFindings: 0, highFindings: 0, lastFault: FAULT, lastPatch: null,
};
const adapter: DashboardAdapter = {
  getSREDashboard: () => DASHBOARD,
  generateBugfixSpec: vi.fn(),
  generateBugfixFile: vi.fn(),
};
const noop = (): void => undefined;
let host: HTMLElement | null = null;
let root: Root | null = null;
function mount(): HTMLElement {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root?.render(
    <SREDashboardPanel adapter={adapter} layout={LAYOUT} patch={null} isPatchApplied={false}
      onApplyPatch={noop} onRollback={noop} />,
  ));
  return host;
}
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  host = null;
  root = null;
});
describe("Instrument Rack accessibility", () => {
  it("is a focusable, labeled region", () => {
    const rack = mount().querySelector<HTMLElement>('[data-tour="sre-panel"]');
    expect(rack?.getAttribute("role")).toBe("region");
    expect(rack?.getAttribute("aria-label")).toBe("Instrument rack");
    expect(rack?.tabIndex).toBe(0);
  });
  it("has no serious or critical axe violations (WCAG 2 A/AA)", async () => {
    const el = mount();
    const results = await axe.run(el, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] },
      rules: { "color-contrast": { enabled: false } },
    });
    const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
});
