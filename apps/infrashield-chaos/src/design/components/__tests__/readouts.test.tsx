/**
 * Render tests for the Gauge, Annunciator, AlarmLog and TopologyMetricsCard readouts.
 * **Validates: Requirements 6.1, 6.2, 6.3, 6.4**
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TopologyMetricsCard } from "../../../components/panels/TopologyMetricsCard.tsx";
import { AlarmLog, type AlarmEntry } from "../AlarmLog.tsx";
import { Annunciator, orderLamps } from "../Annunciator.tsx";
import { Gauge } from "../Gauge.tsx";
describe("Gauge", () => {
  it("rotates the needle across -120deg..120deg", () => {
    expect(renderToStaticMarkup(<Gauge value={0} />)).toContain("rotate(-120deg)");
    expect(renderToStaticMarkup(<Gauge value={50} />)).toContain("rotate(0deg)");
    expect(renderToStaticMarkup(<Gauge value={100} />)).toContain("rotate(120deg)");
  });
  it("clamps out-of-range and non-finite values", () => {
    expect(renderToStaticMarkup(<Gauge value={500} />)).toContain("rotate(120deg)");
    expect(renderToStaticMarkup(<Gauge value={Number.NaN} />)).toContain("rotate(-120deg)");
  });
  it("renders a 56px phosphor readout with the rounded value", () => {
    const html = renderToStaticMarkup(<Gauge value={42.6} />);
    const readout = html.slice(html.indexOf('data-testid="gauge-readout"') - 400);
    expect(readout).toContain("56px");
    expect(readout).toContain("var(--is-phosphor)");
    expect(html).toMatch(/data-testid="gauge-readout">43</);
    expect(html).toMatch(/>%<\/span>/);
    expect(html.replace(/<[^>]*>/g, "").match(/%/g)).toHaveLength(1);
  });
  it("exposes the target angle and draws 11 numerals and 3 zone bands", () => {
    const html = renderToStaticMarkup(<Gauge value={100} />);
    expect(html).toContain('data-angle="120"');
    expect(html.match(/<text /g)).toHaveLength(11);
    expect(html.match(/data-zone=/g)).toHaveLength(3);
  });
});
describe("Annunciator", () => {
  const lamps = orderLamps("t", ["a", "b"], (id) => id.toUpperCase());
  it("renders target first, with only lit lamps marked lit", () => {
    const html = renderToStaticMarkup(<Annunciator lamps={lamps} litIds={new Set<string>(["t"])} />);
    expect(html.match(/data-lit="true"/g)).toHaveLength(1);
    expect(html.match(/data-lit="false"/g)).toHaveLength(2);
    expect(html.indexOf('data-kind="target"')).toBeLessThan(html.indexOf('data-kind="affected"'));
    expect(html).toContain("is-lamp--lit");
  });
});
describe("AlarmLog", () => {
  const entries: AlarmEntry[] = [
    { id: "1", time: "12:00:01", severity: "HIGH", functionName: "alpha", fileLocation: "src/a.ts:3", detail: "Injection" },
    { id: "2", time: "12:00:02", severity: "LOW", functionName: "beta", fileLocation: "src/b.ts:9" },
  ];
  it("prints one line per entry with time, severity, function and location", () => {
    const html = renderToStaticMarkup(<AlarmLog entries={entries} />);
    for (const text of ["12:00:01", "HIGH", "alpha", "src/a.ts:3", "Injection", "LOW", "beta", "src/b.ts:9"]) {
      expect(html).toContain(text);
    }
    expect(html).toContain("--is-danger");
    expect(html).toContain("--is-caution");
  });
  it("shows the empty state with no entries", () => {
    expect(renderToStaticMarkup(<AlarmLog entries={[]} />)).toContain("NO ACTIVE FINDINGS");
  });
});
describe("TopologyMetricsCard", () => {
  const props = { totalFunctions: 7, totalEdges: 5, totalCircularDeps: 0, avgComplexity: 2.345, maxComplexity: 9 };
  it("shows each counter, with average complexity to one decimal", () => {
    const html = renderToStaticMarkup(<TopologyMetricsCard {...props} />);
    for (const label of ["Functions", "Edges", "Circular Deps", "Avg Complexity", "Max Complexity"]) {
      expect(html).toContain(label);
    }
    expect(html).toContain(">7<");
    expect(html).toContain(">5<");
    expect(html).toContain(">2.3<");
    expect(html).toContain(">9<");
  });
  it("colors circular deps safe at zero and caution above zero", () => {
    expect(renderToStaticMarkup(<TopologyMetricsCard {...props} />)).toContain("var(--is-safe)");
    const html = renderToStaticMarkup(<TopologyMetricsCard {...props} totalCircularDeps={2} />);
    expect(html).toContain("var(--is-caution)");
    expect(html).not.toContain("var(--is-safe)");
  });
});
