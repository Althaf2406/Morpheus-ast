/**
 * Panel structure checks: screw heads, ID tag, hazard trim, no blur/shadow, glow only on LEDs.
 * **Validates: Requirements 4.1, 4.2, 4.4, 4.5, 4.6, 4.7**
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { listSourceFiles, readSource } from "../../__tests__/srcFiles.ts";
import { Panel, formatIdTag } from "../Panel.tsx";

const css = readSource("design/panel.css");

describe("Panel markup", () => {
  it("renders the ID tag strip above the body, with the tag text", () => {
    const html = renderToStaticMarkup(
      <Panel idTag={formatIdTag(2, "fault console")}>
        <p>x</p>
      </Panel>,
    );
    expect(html).toContain("PNL-02 // FAULT CONSOLE");
    expect(html.indexOf("is-panel__id-tag")).toBeLessThan(html.indexOf("is-panel__body"));
    expect(html).toContain('class="is-panel"');
    expect(html).not.toContain("is-panel--hazard");
  });

  it("adds the hazard modifier only when hazard is set", () => {
    const html = renderToStaticMarkup(
      <Panel idTag="PNL-02 // FAULT CONSOLE" hazard>
        <span />
      </Panel>,
    );
    expect(html).toContain("is-panel is-panel--hazard");
  });
});

describe("panel.css", () => {
  it("is a flat square board panel with a 1px rail border", () => {
    expect(css).toMatch(/\.is-panel\s*{[^}]*background:\s*var\(--is-board\)/);
    expect(css).toMatch(/\.is-panel\s*{[^}]*border:\s*1px solid var\(--is-rail\)/);
    expect(css).toMatch(/\.is-panel\s*{[^}]*border-radius:\s*0;/);
  });

  it("draws four CSS-only screw heads", () => {
    const rule = /\.is-panel::before\s*{([^}]*)}/.exec(css)?.[1] ?? "";
    expect(rule.match(/radial-gradient\(/g)).toHaveLength(4);
  });

  it("styles the ID tag yellow on black", () => {
    const rule = /\.is-panel__id-tag\s*{([^}]*)}/.exec(css)?.[1] ?? "";
    expect(rule).toContain("background: var(--is-night)");
    expect(rule).toContain("color: var(--is-caution)");
  });

  it("hazard trim uses only caution and night", () => {
    const rule = /\.is-panel--hazard::after\s*{([^}]*)}/.exec(css)?.[1] ?? "";
    expect(rule).toContain("repeating-linear-gradient");
    const vars = new Set(rule.match(/--is-[a-z]+/g));
    expect([...vars].sort()).toEqual(["--is-caution", "--is-night"]);
  });

  it("uses no blur, backdrop-filter, drop-shadow, box-shadow, or text-shadow", () => {
    expect(css).not.toMatch(/blur\(|backdrop-filter|drop-shadow|box-shadow|text-shadow/);
  });

  it("takes colors from --is-* variables only", () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });
});

describe("design sources", () => {
  const design = listSourceFiles().filter((f) => f.startsWith("design/"));

  it("glow (box-shadow, drop-shadow, filter) appears only in LED rules", () => {
    const glow = /(?:box-shadow|text-shadow|filter|backdrop-filter)\s*:\s*(?!none)[^;]+;|drop-shadow\(|blur\(/g;
    const offenders: string[] = [];
    for (const f of design) {
      const text = readSource(f);
      for (const m of text.matchAll(glow)) {
        const open = text.lastIndexOf("{", m.index);
        const selector = text.slice(text.lastIndexOf("}", open) + 1, open);
        if (!/is-led/.test(selector)) offenders.push(`${f}: ${m[0]}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("only the Fault_Console passes hazard to a Panel", () => {
    const users = listSourceFiles().filter(
      (f) => !f.startsWith("design/") && /<Panel[^>]*\bhazard\b/.test(readSource(f)),
    );
    for (const f of users) expect(f).toMatch(/Fault/);
  });
});
