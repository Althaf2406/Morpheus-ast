// @vitest-environment jsdom
/**
 * Accessibility: the landing page passes axe-core WCAG 2 A/AA rules that run in jsdom
 * (no serious or critical violations). Color contrast is covered by contrast.pbt.test.ts.
 */
import axe from "axe-core";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "./App";
afterEach(cleanup);
describe("Landing page accessibility", () => {
  it("has no serious or critical axe violations (WCAG 2 A/AA)", async () => {
    const { container } = render(<App />);
    const results = await axe.run(container, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] },
      rules: { "color-contrast": { enabled: false }, region: { enabled: false } },
    });
    const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
});
