import { existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Resolved from the site package root (vitest runs with cwd = site/).
const PREVIEW_PATHS: readonly string[] = [
  "public/previews/infrashield-preview.webp",
  "public/previews/necro-preview.webp",
];

function problemFor(relativePath: string): string | null {
  const absolute = resolve(process.cwd(), relativePath);
  if (!existsSync(absolute)) {
    return `site/${relativePath} is missing`;
  }
  if (statSync(absolute).size === 0) {
    return `site/${relativePath} is empty`;
  }
  return null;
}

describe("preview assets", () => {
  it("both preview images exist and are non-empty", () => {
    const problems = PREVIEW_PATHS.map(problemFor).filter(
      (p): p is string => p !== null,
    );
    expect(problems, `Preview asset problems:\n${problems.join("\n")}`).toEqual([]);
  });
});
