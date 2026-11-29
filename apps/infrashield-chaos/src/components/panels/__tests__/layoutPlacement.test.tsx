// @vitest-environment jsdom
/**
 * Layout placement: Fault Console at the left with the only hazard trim, Instrument Rack at the right.
 * **Validates: Requirements 4.4, 6.5, 6.6**
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { CyberCityLayout, SREDashboardData } from "../../../adapter.ts";
import { FaultToolbar } from "../../city/FaultToolbar.tsx";
import { SREDashboardPanel, type DashboardAdapter } from "../SREDashboardPanel.tsx";
import { FAULT, NODES } from "./panelFixtures.ts";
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
function rack(embedded = false): string {
  return renderToStaticMarkup(
    <SREDashboardPanel adapter={adapter} layout={LAYOUT} patch={null} isPatchApplied={false}
      onApplyPatch={noop} onRollback={noop} embedded={embedded} />,
  );
}
describe("Fault Console placement", () => {
  const html = renderToStaticMarkup(
    <FaultToolbar faultType="UNCAUGHT_EXCEPTION" onFaultTypeChange={noop} isActive={false} onInject={noop} onReset={noop} />,
  );
  it("is PNL-02, anchored left, and carries the hazard trim", () => {
    expect(html).toContain("PNL-02 // FAULT CONSOLE");
    expect(html).toContain("left:16px");
    expect(html).not.toContain("right:");
    expect(html).toContain("is-panel--hazard");
  });
});
describe("Instrument Rack placement", () => {
  it("docks to the right edge with PNL-03, PNL-05, PNL-07 and PNL-04 panels, in that order", () => {
    const html = rack();
    expect(html).toContain("right:0");
    const rackTag = html.slice(0, html.indexOf(">") + 1);
    expect(rackTag).not.toMatch(/[;"]left:/);
    expect(html).toContain('data-testid="gauge"');
    const tags = ["PNL-03 // INSTRUMENT RACK", "PNL-05 // PATCH BAY", "PNL-07 // ANNUNCIATOR", "PNL-04 // ALARM LOG"];
    const at = tags.map((t) => html.indexOf(t));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });
  it("renders when idle: gauge at 0, NO ACTIVE FAULT, counters, alarm log, disabled actions", () => {
    const idle: DashboardAdapter = { ...adapter, getSREDashboard: () => ({ ...DASHBOARD, lastFault: null }) };
    const html = renderToStaticMarkup(
      <SREDashboardPanel adapter={idle} layout={LAYOUT} patch={null} isPatchApplied={false}
        onApplyPatch={noop} onRollback={noop} />,
    );
    expect(html).toContain('data-tour="sre-panel"');
    expect(html).toContain("NO ACTIVE FAULT");
    expect(html).toContain("Functions");
    expect(html).toContain("NO ACTIVE FINDINGS");
    expect(html).not.toContain("Cascade (");
    expect(html).toMatch(/<button[^>]*disabled[^>]*>Apply Patch/);
  });
  it("has no hazard trim on any rack panel", () => {
    expect(rack()).not.toContain("is-panel--hazard");
    expect(rack(true)).not.toContain("is-panel--hazard");
  });
});
