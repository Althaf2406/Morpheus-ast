import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import * as fc from "fast-check";
import { App } from "../../App";

afterEach(cleanup);

/** True when every level is at most one greater than the max level seen so far. */
function neverSkipsLevel(levels: readonly number[]): boolean {
  let max = 0;
  for (const level of levels) {
    if (level > max + 1) return false;
    max = Math.max(max, level);
  }
  return true;
}

function renderedHeadingLevels(): number[] {
  const { container, unmount } = render(<App />);
  try {
    const nodes = container.querySelectorAll("h1, h2, h3, h4, h5, h6, [role='heading']");
    return Array.from(nodes).map((node) => {
      const aria = node.getAttribute("aria-level");
      if (node.getAttribute("role") === "heading" && aria !== null) return Number(aria);
      return Number(node.tagName.charAt(1));
    });
  } finally {
    unmount();
  }
}

/** Builds a sequence that is valid by construction: each step is 1..max+1. */
const validSequence = fc
  .array(fc.nat({ max: 5 }), { minLength: 1, maxLength: 20 })
  .map((picks) => {
    const levels: number[] = [];
    let max = 0;
    for (const pick of picks) {
      const level = 1 + (pick % (max + 1));
      levels.push(level);
      max = Math.max(max, level);
    }
    return levels;
  });

describe("Heading order", () => {
  // Feature: landing-two-worlds, Property 6: Heading levels never skip a level
  // **Validates: Requirements 9.2**
  it("Feature: landing-two-worlds, Property 6: Heading levels never skip a level", () => {
    const levels = renderedHeadingLevels();
    expect(levels.length).toBeGreaterThan(0);
    expect(neverSkipsLevel(levels)).toBe(true);

    // The checker accepts every valid sequence.
    fc.assert(
      fc.property(validSequence, (seq) => neverSkipsLevel(seq)),
      { numRuns: 100 },
    );

    // The checker rejects a sequence once a level jumps past max + 1.
    fc.assert(
      fc.property(validSequence, fc.integer({ min: 2, max: 4 }), (seq, jump) => {
        const max = Math.max(...seq);
        return !neverSkipsLevel([...seq, max + jump]);
      }),
      { numRuns: 100 },
    );

    // The checker agrees with a pairwise oracle on arbitrary sequences.
    fc.assert(
      fc.property(fc.array(fc.integer({ min: 1, max: 6 }), { maxLength: 15 }), (seq) => {
        const oracle = seq.every(
          (level, i) => level <= (i === 0 ? 0 : Math.max(...seq.slice(0, i))) + 1,
        );
        return neverSkipsLevel(seq) === oracle;
      }),
      { numRuns: 100 },
    );
  });
});
