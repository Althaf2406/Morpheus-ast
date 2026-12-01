import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Hero } from "../Hero";
import { ENGINE_STAGES } from "../specimenData";

afterEach(cleanup);

describe("Hero", () => {
  it("renders exactly one h1 with the product label above it", () => {
    const { container } = render(<Hero />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("One bug, three bodies");
    const brand = container.querySelector(".hero-brand");
    expect(brand?.textContent).toBe("morpheus-ast");
    expect(brand?.closest("h1")).toBeNull();
  });

  it("shows the headline and sub-headline", () => {
    render(<Hero />);
    expect(screen.getByText("Find it. Measure it. Fix it. Undo it.")).toBeTruthy();
    expect(
      screen.getByText(/headless TypeScript engine that finds defects, computes their blast radius/),
    ).toBeTruthy();
  });

  it("links the CTAs to the try-code section and the demo", () => {
    render(<Hero />);
    expect(screen.getByRole("link", { name: "Try it on your own code" }).getAttribute("href")).toBe("#try-code");
    expect(screen.getByRole("link", { name: "Watch the demo" }).getAttribute("href")).toBe("#demo");
  });

  it("has no video, no old world cards and includes the specimen diagram", () => {
    const { container } = render(<Hero />);
    expect(container.querySelector("video")).toBeNull();
    expect(container.querySelector("article, img, .hero-half, .hairline")).toBeNull();
    expect(container.querySelector("figure.specimen")).not.toBeNull();
  });
  it("places the headline right after the h1 and has one sub-headline", () => {
    const { container } = render(<Hero />);
    const h1 = container.querySelector("h1");
    expect(h1?.nextElementSibling?.textContent).toBe("Find it. Measure it. Fix it. Undo it.");
    expect(h1?.nextElementSibling?.nextElementSibling?.className).toBe("hero-subtitle");
  });
  it("embeds the four engine stages and the three chip links", () => {
    const { container } = render(<Hero />);
    const stages = [...container.querySelectorAll(".specimen-stage")].map((el) => el.textContent);
    expect(stages).toEqual([...ENGINE_STAGES]);
    expect(container.querySelectorAll("a.specimen-chip")).toHaveLength(3);
    expect(container.querySelector("#demo")).toBeNull();
  });
});
