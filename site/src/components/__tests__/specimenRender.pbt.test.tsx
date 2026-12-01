import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, render } from "@testing-library/react";
import * as fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CliBand } from "../CliBand";
import { SpecimenDiagram } from "../SpecimenDiagram";
import { BODY_CHIPS, CLI_COMMAND, CLI_RESULT_LINES, OUTCOME } from "../specimenData";
import type { BodyChipData, CliResultLine } from "../specimenData";
/**
 * Feature: landing-core-story, Property 1: Body_Chip and CLI result rendering reflects Specimen_Data
 *
 * Validates: Requirements 2.3, 2.5, 10.7
 */
interface Live {
  chips: readonly BodyChipData[];
  lines: readonly CliResultLine[];
}
const live = vi.hoisted((): { current: Live | null } => ({ current: null }));
vi.mock("../specimenData", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../specimenData")>();
  return {
    ...actual,
    get BODY_CHIPS() {
      return live.current?.chips ?? actual.BODY_CHIPS;
    },
    get CLI_RESULT_LINES() {
      return live.current?.lines ?? actual.CLI_RESULT_LINES;
    },
  };
});
const NUM_RUNS = 100;
const KINDS = ["necro", "infra", "cli"] as const;
const text = fc.string({ minLength: 1, maxLength: 30 }).filter((s) => s.trim() === s && s !== "");
const href = fc.oneof(fc.webUrl(), fc.constant("#cli-band"), text.map((s) => `#${encodeURIComponent(s)}`));
const chipsArb: fc.Arbitrary<readonly BodyChipData[]> = fc
  .tuple(...KINDS.map(() => fc.tuple(text, href, text)))
  .map((rows) => rows.map(([label, h, aria], i) => ({ kind: KINDS[i] ?? "cli", label, href: h, ariaLabel: aria })));
const linesArb: fc.Arbitrary<readonly CliResultLine[]> = fc
  .uniqueArray(text, { minLength: 3, maxLength: 3 })
  .map((texts) => texts.map((t) => ({ text: t })));
beforeEach(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("prefers-reduced-motion"),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
});
afterEach(() => {
  cleanup();
  live.current = null;
  vi.unstubAllGlobals();
});
describe("Property 1: chip and CLI result rendering reflects Specimen_Data", () => {
  it("renders every chip label, href and aria-label from the data module", () => {
    fc.assert(
      fc.property(chipsArb, linesArb, (chips, lines) => {
        live.current = { chips, lines };
        const { container, unmount } = render(<SpecimenDiagram />);
        const anchors = Array.from(container.querySelectorAll<HTMLAnchorElement>("a.specimen-chip"));
        expect(anchors).toHaveLength(chips.length);
        chips.forEach((chip, i) => {
          expect(anchors[i]?.textContent).toBe(chip.label);
          expect(anchors[i]?.getAttribute("href")).toBe(chip.href);
          expect(anchors[i]?.getAttribute("aria-label")).toBe(`${chip.ariaLabel}: ${chip.label}`);
          expect(anchors[i]?.classList.contains(`specimen-chip--${chip.kind}`)).toBe(true);
        });
        unmount();
      }),
      { numRuns: NUM_RUNS },
    );
  });
  it("renders every CLI result line from the data module, in order", () => {
    fc.assert(
      fc.property(chipsArb, linesArb, (chips, lines) => {
        live.current = { chips, lines };
        const { container, unmount } = render(<CliBand />);
        const items = Array.from(container.querySelectorAll("li.cli-band-line"));
        expect(items.map((li) => li.textContent)).toEqual(lines.map((l) => l.text));
        unmount();
      }),
      { numRuns: NUM_RUNS },
    );
  });
  it("shows no chip label or result line that is absent from the data module", () => {
    fc.assert(
      fc.property(chipsArb, linesArb, (chips, lines) => {
        live.current = { chips, lines };
        const diagram = render(<SpecimenDiagram />);
        const labels = Array.from(diagram.container.querySelectorAll("a.specimen-chip")).map((a) => a.textContent);
        expect(labels.sort()).toEqual(chips.map((c) => c.label).sort());
        diagram.unmount();
        const band = render(<CliBand />);
        const shown = Array.from(band.container.querySelectorAll("li")).map((li) => li.textContent);
        expect(shown.sort()).toEqual(lines.map((l) => l.text).sort());
        band.unmount();
      }),
      { numRuns: NUM_RUNS },
    );
  });
  it("keeps chip, outcome and CLI literals out of the component sources", () => {
    const literals = [
      ...BODY_CHIPS.map((c) => c.label),
      ...CLI_RESULT_LINES.map((l) => l.text),
      OUTCOME.rollbackBadge,
      CLI_COMMAND,
    ];
    for (const file of ["SpecimenDiagram.tsx", "CliBand.tsx"]) {
      const source = readFileSync(resolve(__dirname, "..", file), "utf8");
      for (const literal of literals) expect(source, `${file}: ${literal}`).not.toContain(literal);
    }
  });
});
