import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { INFRA_URL, NECRO_URL } from "../WorldCard";
import { BuiltWithKiro } from "../BuiltWithKiro";
import { Footer } from "../Footer";
import { Hero } from "../Hero";
import { HowItWorks } from "../HowItWorks";

afterEach(cleanup);

describe("Hero", () => {
  it("renders the heading", () => {
    render(<Hero />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "MORPHEUS-AST: One skeleton. Two worlds.",
    );
  });
});

describe("HowItWorks", () => {
  it("renders exactly 3 steps in order", () => {
    const { container } = render(<HowItWorks />);
    const lists = container.querySelectorAll("ol");
    expect(lists).toHaveLength(1);
    expect(container.querySelectorAll("ul")).toHaveLength(0);
    const items = Array.from(lists[0]?.children ?? []);
    expect(items.map((li) => li.tagName)).toEqual(["LI", "LI", "LI"]);
    expect(within(lists[0] as HTMLElement).getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "Parse",
      "Analyze",
      "Mutate",
    ]);
    expect(items.map((li) => li.querySelector("h3")?.textContent)).toEqual(["Parse", "Analyze", "Mutate"]);
    expect(items[0]?.textContent).toContain("TypeScript Compiler API");
    expect(items[1]?.textContent).toContain("blast radius");
    expect(items[2]?.textContent).toContain("SHA-256 verified rollback");
    expect(screen.getByText(/zero domain words in the core/)).toBeTruthy();
  });
});
describe("BuiltWithKiro", () => {
  it("shows five ledger items and links to the repo and usage doc", () => {
    render(<BuiltWithKiro />);
    for (const feature of ["Specs", "Steering", "Hooks", "Tests", "Property-based tests"]) {
      expect(screen.getByText(feature)).toBeTruthy();
    }
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    expect(screen.getByRole("link", { name: "View on GitHub" }).getAttribute("href")).toBe(
      "https://github.com/Althaf2406/Morpheus-ast",
    );
    const doc = screen.getByRole("link", { name: "Read how we used Kiro" }).getAttribute("href");
    expect(doc?.startsWith("https://github.com/Althaf2406/Morpheus-ast")).toBe(true);
    expect(doc?.endsWith("docs/KIRO_USAGE.md")).toBe(true);
  });
});
describe("BuiltWithKiro ledger items", () => {
  it("renders a count and a visible <code> command in each item", () => {
    render(<BuiltWithKiro />);
    for (const item of screen.getAllByRole("listitem")) {
      const fact = item.querySelector("p")?.textContent ?? "";
      expect(fact).toMatch(/\d+/);
      const code = item.querySelector("code");
      expect(code).not.toBeNull();
      expect((code?.textContent ?? "").trim().length).toBeGreaterThan(0);
    }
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
