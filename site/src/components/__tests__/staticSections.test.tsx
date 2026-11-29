import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { INFRA_URL, NECRO_URL } from "../WorldCard";
import { BuiltWithKiro, FEATURES } from "../BuiltWithKiro";
import { Footer } from "../Footer";
import { Hero } from "../Hero";

afterEach(cleanup);

describe("Hero", () => {
  it("renders the heading", () => {
    render(<Hero />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "One skeleton. Two worlds.",
    );
  });
});

describe("BuiltWithKiro", () => {
  it("shows seven ledger rows and links to the repo and usage doc", () => {
    render(<BuiltWithKiro />);
    for (const feature of FEATURES) {
      expect(screen.getByText(feature.name)).toBeTruthy();
    }
    expect(screen.getAllByRole("listitem")).toHaveLength(7);
    expect(screen.getByRole("link", { name: "View on GitHub" }).getAttribute("href")).toBe(
      "https://github.com/Althaf2406/Morpheus-ast",
    );
    const doc = screen.getByRole("link", { name: "Read how we used Kiro" }).getAttribute("href");
    expect(doc?.startsWith("https://github.com/Althaf2406/Morpheus-ast")).toBe(true);
    expect(doc?.endsWith("docs/KIRO_USAGE.md")).toBe(true);
  });
});
describe("BuiltWithKiro ledger items", () => {
  it("renders a count in each row and no raw command", () => {
    const { container } = render(<BuiltWithKiro />);
    for (const item of screen.getAllByRole("listitem")) {
      expect(item.querySelector("p")?.textContent ?? "").toMatch(/\d+/);
    }
    expect(container.querySelector("code")).toBeNull();
    expect(screen.getByText(/verified by script/i)).toBeTruthy();
  });
});
describe("Footer", () => {
  it("shows event, license and team names", () => {
    render(<Footer />);
    const text = screen.getByRole("contentinfo").textContent ?? "";
    for (const part of ["Kiroween 2026", "Skeleton Crew", "MIT license", "Althaf", "Bryan Carlie"]) {
      expect(text).toContain(part);
    }
  });

  it("exposes a single contentinfo landmark with the license text", () => {
    render(<Footer />);
    expect(screen.getAllByRole("contentinfo")).toHaveLength(1);
    expect(screen.getByText("MIT license")).toBeTruthy();
  });

  it("links to the repository and both applications", () => {
    render(<Footer />);
    const footer = within(screen.getByRole("contentinfo"));
    expect(footer.getByRole("link", { name: "Source repository" }).getAttribute("href")).toBe(
      "https://github.com/Althaf2406/Morpheus-ast",
    );
    expect(footer.getByRole("link", { name: "InfraShield" }).getAttribute("href")).toBe(INFRA_URL);
    expect(footer.getByRole("link", { name: "Necro Compiler" }).getAttribute("href")).toBe(NECRO_URL);
    expect(footer.getAllByRole("link")).toHaveLength(3);
  });
});
