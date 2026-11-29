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

  it("renders two consumer nodes", () => {
    const svg = renderSvg();
    expect(svg.querySelectorAll('[data-node="consumer"]')).toHaveLength(2);
  });
});
