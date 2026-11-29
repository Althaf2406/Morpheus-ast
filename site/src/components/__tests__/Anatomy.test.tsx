import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { Anatomy } from "../Anatomy";

afterEach(cleanup);

function renderSvg(): SVGSVGElement {
  const { container } = render(<Anatomy />);
  const svg = container.querySelector("svg");
  if (svg === null) throw new Error("anatomy svg missing");
  return svg;
}

describe("Anatomy", () => {
  it("has a non-empty <title> and <desc> inside the svg", () => {
    const svg = renderSvg();
    const title = svg.querySelector("title");
    const desc = svg.querySelector("desc");
    expect(title?.textContent?.trim()).toBeTruthy();
    expect(desc?.textContent?.trim()).toBeTruthy();
  });

  it("links the svg to its title and desc via aria-labelledby", () => {
    const svg = renderSvg();
    const ids = (svg.getAttribute("aria-labelledby") ?? "").split(/\s+/);
    expect(ids).toHaveLength(2);
    for (const id of ids) {
      expect(svg.querySelector(`#${id}`)).not.toBeNull();
    }
  });

  it("renders one central engine node", () => {
    const svg = renderSvg();
    expect(svg.querySelectorAll('[data-node="engine"]')).toHaveLength(1);
  });

  it("renders three consumer bodies", () => {
    const svg = renderSvg();
    expect(svg.querySelectorAll('[data-node="consumer"]')).toHaveLength(3);
  });
  it("draws four numbered stages on the spine in order", () => {
    const svg = renderSvg();
    const stages = Array.from(svg.querySelectorAll(".anatomy-stage"));
    expect(stages.map((g) => g.querySelector(".anatomy-callout-num")?.textContent)).toEqual(["1", "2", "3", "4"]);
    expect(stages.map((g) => g.querySelector(".anatomy-stage-name")?.textContent)).toEqual([
      "Parse",
      "Analyze",
      "Mutate",
      "Verify (SHA-256)",
    ]);
  });
  it("uses a single h2 titled for the skeleton and states the boundary rule", () => {
    const { container } = render(<Anatomy />);
    const headings = container.querySelectorAll("h1, h2, h3, h4");
    expect(Array.from(headings).map((h) => `${h.tagName}:${h.textContent}`)).toEqual([
      "H2:Anatomy of the skeleton",
    ]);
    expect(container.querySelector(".anatomy-note")?.textContent).toContain("lint:boundaries");
  });
  it("switches to the vertical layout below 900px", () => {
    const original = window.matchMedia;
    window.matchMedia = ((query: string) =>
      ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined }) as unknown as MediaQueryList) as typeof window.matchMedia;
    try {
      const svg = renderSvg();
      expect(svg.getAttribute("data-layout")).toBe("vertical");
      expect(svg.querySelectorAll('[data-node="engine"]')).toHaveLength(1);
      expect(svg.querySelectorAll('[data-node="consumer"]')).toHaveLength(3);
    } finally {
      window.matchMedia = original;
    }
  });
});
