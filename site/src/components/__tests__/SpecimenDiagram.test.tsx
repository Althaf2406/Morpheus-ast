import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { INFRA_URL, NECRO_URL } from "../../urls";
import { SpecimenDiagram } from "../SpecimenDiagram";
import { BODY_CHIPS, ENGINE_STAGES, OUTCOME, SPECIMEN_TEXT_ALTERNATIVE } from "../specimenData";

function mockMotion(reduce: boolean): void {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduce && query.includes("prefers-reduced-motion"),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

/** Advance in small ticks so each re-render can schedule the next timer. */
function elapse(ms: number): void {
  for (let t = 0; t < ms; t += 100) {
    act(() => {
      vi.advanceTimersByTime(100);
    });
  }
}

function step(container: HTMLElement): string | null {
  return container.querySelector("figure.specimen")?.getAttribute("data-step") ?? null;
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("SpecimenDiagram content", () => {
  beforeEach(() => mockMotion(false));

  it("lists the four stages in order", () => {
    const { container } = render(<SpecimenDiagram />);
    const stages = [...container.querySelectorAll(".specimen-stage")].map((el) => el.textContent);
    expect(stages).toEqual(["Parse", "Analyze", "Mutate", "Verify"]);
    expect(stages).toEqual([...ENGINE_STAGES]);
  });

  it("renders three chip anchors with the expected hrefs", () => {
    const { container } = render(<SpecimenDiagram />);
    const hrefs = [...container.querySelectorAll("a.specimen-chip")].map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual([NECRO_URL, INFRA_URL, "#cli-band"]);
  });

  it("shows the rollback badge, the diff and a text alternative", () => {
    const { container } = render(<SpecimenDiagram />);
    expect(screen.getByText("rollback verified · SHA-256 identical")).toBeTruthy();
    expect(OUTCOME.rollbackBadge).toBe("rollback verified · SHA-256 identical");
    const added = [...container.querySelectorAll(".specimen-diff-add")].map((el) => el.textContent);
    expect(added.join("")).toContain("+ } catch (error) {");
    expect(added[0]).toBe("+ try {\n");
    expect(container.querySelector(".specimen-diff-note")?.textContent).toBe(
      `  …${OUTCOME.reindentedLines} lines re-indented\n`,
    );
    const alt = container.querySelector("figcaption");
    expect(alt?.textContent).toBe(SPECIMEN_TEXT_ALTERNATIVE);
    expect(alt?.textContent).toMatch(/bug|uncaught/);
    expect(alt?.textContent).toMatch(/rollback/);
  });
});

describe("SpecimenDiagram flow", () => {
  beforeEach(() => mockMotion(false));
  it("keeps chip text equal to the data labels, with accessible names", () => {
    const { container } = render(<SpecimenDiagram />);
    const chips = [...container.querySelectorAll("a.specimen-chip")];
    expect(chips.map((a) => a.textContent)).toEqual(BODY_CHIPS.map((c) => c.label));
    expect(chips.map((a) => a.getAttribute("aria-label"))).toEqual(
      BODY_CHIPS.map((c) => `${c.ariaLabel}: ${c.label}`),
    );
    expect(chips.map((a) => a.className)).toEqual([
      "specimen-chip specimen-chip--necro",
      "specimen-chip specimen-chip--infra",
      "specimen-chip specimen-chip--cli",
    ]);
  });
  it("draws connectors as aria-hidden elements and wraps code lines with gutters", () => {
    const { container } = render(<SpecimenDiagram />);
    const links = container.querySelectorAll(".specimen-link, .specimen-fan");
    expect(links).toHaveLength(3);
    links.forEach((el) => expect(el.getAttribute("aria-hidden")).toBe("true"));
    expect(container.querySelectorAll(".specimen-fan-arm")).toHaveLength(3);
    expect(container.querySelectorAll(".specimen-gutter[aria-hidden='true']").length).toBeGreaterThan(0);
  });
});
describe("SpecimenDiagram timing", () => {
  it("renders the final step synchronously under reduced motion", () => {
    mockMotion(true);
    const { container } = render(<SpecimenDiagram />);
    expect(step(container)).toBe("3");
  });

  it("starts at step 0 and reaches step 3 within 4000ms ± 500ms, then stays", () => {
    mockMotion(false);
    vi.useFakeTimers();
    const { container } = render(<SpecimenDiagram />);
    expect(step(container)).toBe("0");
    elapse(3500);
    expect(step(container)).not.toBe("3");
    elapse(1000);
    expect(step(container)).toBe("3");
    elapse(20000);
    expect(step(container)).toBe("3");
  });
});

describe("specimen CSS", () => {
  const dir = resolve(__dirname, "..");
  const css = ["specimenDiagram.css", "specimenChips.css", "specimenFlow.css"]
    .map((f) => readFileSync(resolve(dir, f), "utf8"))
    .join("\n");

  it("transitions only transform or opacity, each at most 400ms", () => {
    const decls = [...css.matchAll(/transition\s*:([^;]+);/g)].map((m) => m[1] ?? "");
    expect(decls.length).toBeGreaterThan(0);
    for (const decl of decls) {
      for (const part of decl.split(",")) {
        expect(part.trim()).toMatch(/^(transform|opacity)\s+var\(--dur-(fast|expand)\)/);
      }
    }
    expect(css).not.toMatch(/transition-property|animation\s*:|@keyframes/);
  });

  it("never dims text below full opacity, so every step keeps AA contrast", () => {
    const values = [...css.matchAll(/(?<![-\w])opacity\s*:\s*([\d.]+)/g)].map((m) => Number(m[1]));
    expect(values.filter((v) => v < 1)).toEqual([]);
  });
  it("has no outer panel borders, gradients or backdrop filters", () => {
    expect(css).not.toMatch(/gradient|backdrop-filter/);
    const panel = /\.specimen-panel\s*{[^}]*}/.exec(css)?.[0] ?? "";
    expect(panel).not.toMatch(/border\s*:/);
    expect(panel).not.toMatch(/background/);
  });
  it("animates connectors with transform scale only", () => {
    expect(css).toMatch(/scaleX\(0\)/);
    expect(css).toMatch(/scaleY\(0\)/);
    expect(css).not.toMatch(/stroke-dash|(?:width|height|top|left)\s*var\(--dur/);
  });
});
