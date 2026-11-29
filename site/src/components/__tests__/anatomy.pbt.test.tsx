import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import * as fc from "fast-check";
import { Anatomy } from "../Anatomy";

afterEach(cleanup);

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");

function renderedLabels(): string[] {
  const { container, unmount } = render(<Anatomy />);
  try {
    const texts = Array.from(container.querySelectorAll("svg text[data-path]"));
    return texts.map((node) => (node.textContent ?? "").trim());
  } finally {
    unmount();
  }
}

describe("Anatomy diagram labels", () => {
  // Feature: landing-two-worlds, Property 4: Anatomy diagram labels always name real repository paths
  // **Validates: Requirements 4.3**
  it("Feature: landing-two-worlds, Property 4: Anatomy diagram labels always name real repository paths", () => {
    const labels = renderedLabels();
    expect(labels).toHaveLength(4);

    fc.assert(
      fc.property(fc.constantFrom(...labels), (label) => {
        return label !== "" && existsSync(resolve(REPO_ROOT, label));
      }),
      { numRuns: 100 },
    );
  });
});
