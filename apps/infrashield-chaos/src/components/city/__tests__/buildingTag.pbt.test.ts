/**
 * Feature: infrashield-visual-world, Property 19: Building_Tag text contains the function's name, file:line, and complexity
 * **Validates: Requirements 13.1, 13.2**
 */
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { buildingTagText } from "../buildingTag.ts";

const nodeArb = fc.record({
  name: fc.string(),
  filePath: fc.string(),
  complexity: fc.integer({ min: 0, max: 10_000 }),
});

describe("Property 19: buildingTagText", () => {
  it("contains the name, the file path, and the complexity as a string", () => {
    fc.assert(
      fc.property(nodeArb, (node) => {
        const tag = buildingTagText(node);
        expect(tag.nameText).toContain(node.name);
        expect(tag.locationText).toContain(node.filePath);
        expect(tag.complexityText).toContain(String(node.complexity));
      }),
      { numRuns: 100 },
    );
  });
});
