import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { HALVES, Hero } from "../Hero";
import { INFRA_URL, NECRO_URL } from "../WorldCard";

afterEach(cleanup);

function renderHero(): { container: HTMLElement; halves: HTMLElement[]; row: HTMLElement } {
  const { container } = render(<Hero />);
  const halves = Array.from(container.querySelectorAll<HTMLElement>("article.hero-half"));
  const row = container.querySelector<HTMLElement>(".hero-halves");
  if (row === null) throw new Error("hero-halves container missing");
  return { container, halves, row };
}

function flags(halves: HTMLElement[]): (string | null)[] {
  return halves.map((half) => half.getAttribute("data-expanded"));
}

describe("Hero", () => {
  it("renders exactly one h1", () => {
    renderHero();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("sets the h1 text and puts the product name in a label above it", () => {
    const { container } = renderHero();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("One skeleton. Two worlds.");
    const brand = container.querySelector(".hero-brand");
    expect(brand?.textContent).toBe("morpheus-ast");
    expect(brand?.closest("h1")).toBeNull();
  });
  it("renders two halves, serious first and gothic second", () => {
    const { halves } = renderHero();
    expect(halves).toHaveLength(2);
    expect(halves[0]?.className).toContain("hero-half--serious");
    expect(halves[1]?.className).toContain("hero-half--gothic");
  });

  it("draws the Hairline as an aria-hidden SVG with circle nodes and path edges", () => {
    const { container } = renderHero();
    const svg = container.querySelector(".hero-hairline svg");
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.querySelectorAll("circle").length).toBeGreaterThan(0);
    expect(svg?.querySelectorAll("path").length).toBeGreaterThan(0);
    for (const circle of Array.from(svg?.querySelectorAll("circle") ?? [])) {
      const r = Number(circle.getAttribute("r"));
      expect(r).toBeGreaterThanOrEqual(3);
      expect(r).toBeLessThanOrEqual(4);
    }
  });

  it("starts with equal size and no half expanded", () => {
    const { halves, row } = renderHero();
    expect(row.getAttribute("data-expanded")).toBe("none");
    expect(flags(halves)).toEqual(["false", "false"]);
  });

  it.each([0, 1])("hover on half %i expands only that half and restores on leave", (index) => {
    const { halves, row } = renderHero();
    const target = halves[index];
    if (target === undefined) throw new Error("half missing");
    fireEvent.pointerEnter(target);
    expect(flags(halves)).toEqual(halves.map((_, i) => String(i === index)));
    expect(row.getAttribute("data-expanded")).toBe(HALVES[index]?.id);
    fireEvent.pointerLeave(target);
    expect(flags(halves)).toEqual(["false", "false"]);
    expect(row.getAttribute("data-expanded")).toBe("none");
  });

  it.each([0, 1])("focus on a link in half %i expands that half and restores on blur", (index) => {
    const { halves, row } = renderHero();
    const link = halves[index]?.querySelector("a");
    if (!link) throw new Error("link missing");
    fireEvent.focus(link);
    expect(flags(halves)).toEqual(halves.map((_, i) => String(i === index)));
    fireEvent.blur(link);
    expect(flags(halves)).toEqual(["false", "false"]);
    expect(row.getAttribute("data-expanded")).toBe("none");
  });

  it("links to both applications", () => {
    renderHero();
    expect(screen.getByRole("link", { name: "Enter InfraShield 3D" }).getAttribute("href")).toBe(INFRA_URL);
    expect(screen.getByRole("link", { name: "Enter NECRO-COMPILER" }).getAttribute("href")).toBe(NECRO_URL);
  });
});
