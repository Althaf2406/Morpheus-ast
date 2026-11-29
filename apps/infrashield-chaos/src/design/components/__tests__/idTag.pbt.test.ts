/**
 * Property-based test: ID tag formatting.
 *
 * **Feature: infrashield-visual-world, Property 2: ID tag formatting**
 * **Validates: Requirements 4.3**
 */
import * as fc from "fast-check";
import { describe, it, expect } from "vitest";
import { formatIdTag } from "../IdTag.tsx";

describe("Property 2: ID tag formatting", () => {
  it("returns PNL-NN // NAME with zero-padded number and uppercased name", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 99 }),
        fc.string({ minLength: 1 }),
        (n, name) => {
          const tag = formatIdTag(n, name);
          const nn = n < 10 ? `0${n}` : String(n);
          expect(tag).toBe(`PNL-${nn} // ${name.toUpperCase()}`);
          expect(tag.startsWith(`PNL-${nn} // `)).toBe(true);
          expect(tag.slice(`PNL-${nn} // `.length)).toBe(name.toUpperCase());
        },
      ),
      { numRuns: 100 },
    );
  });
});
