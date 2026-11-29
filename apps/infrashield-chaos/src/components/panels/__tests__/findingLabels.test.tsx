// @vitest-environment jsdom
/**
 * Label table for the new finding categories.
 *
 * **Validates: Requirements 8.1**
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { CyberCityLayout } from "../../../adapter.ts";
import { FINDING } from "./panelFixtures.ts";
import { findingLabel } from "../findingLabels.ts";
import { SecurityFindingsCard } from "../SecurityFindingsCard.tsx";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// --- Setup ---
type Category = CyberCityLayout["securityFindings"][number]["category"];

const NEW_CATEGORIES: readonly Category[] = ["LOOSE_EQUALITY", "EMPTY_CATCH", "VAR_DECLARATION"];

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

// --- Tests ---
describe("finding label table", () => {
  it.each(NEW_CATEGORIES)("has a non-empty label for %s", (category) => {
    const label = findingLabel(category);
    expect(label).not.toBeNull();
    expect(label!.trim().length).toBeGreaterThan(0);
  });

  it.each(NEW_CATEGORIES)("shows the %s label in the Security Findings panel", (category) => {
    const label = findingLabel(category)!;
    const finding = { ...FINDING, findingId: `f-${category}`, category, title: "row-title" };

    act(() => root.render(<SecurityFindingsCard findings={[finding]} />));

    expect(container.textContent).toContain(label);
  });
});
