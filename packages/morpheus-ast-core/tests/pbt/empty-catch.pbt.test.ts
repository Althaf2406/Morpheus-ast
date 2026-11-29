/**
 * tests/pbt/empty-catch.pbt.test.ts
 *
 * Feature: new-remediation-rules, Property 4: Empty-catch detection respects loop adjacency and function boundaries
 *
 * **Validates: Requirements 2.1, 2.2, 2.3, 2.4**
 */
import * as fc from "fast-check";
import { RUNS } from "./helpers/new-rules-gen.js";
import { content, scanCategory } from "./helpers/scan-helpers.js";
import type { Content } from "./helpers/scan-helpers.js";

type Loop = "for" | "while" | "do" | "forof" | "forin";
type Layer = { readonly kind: "loop"; readonly loop: Loop } | { readonly kind: "fn" };

const loopKind = fc.constantFrom<Loop>("for", "while", "do", "forof", "forin");
const layer: fc.Arbitrary<Layer> = fc.oneof(
  loopKind.map((loop): Layer => ({ kind: "loop", loop })),
  fc.constant<Layer>({ kind: "fn" })
);
/** Layers from outermost to innermost, wrapping the try/catch. The target function `target` is the outermost function. */
const layers = fc.array(layer, { maxLength: 4 });
const withBinding = fc.boolean();

function openLoop(loop: Loop): { open: string; close: string } {
  switch (loop) {
    case "for":
      return { open: "for (let i = 0; i < 3; i++) {", close: "}" };
    case "while":
      return { open: "while (cond()) {", close: "}" };
    case "do":
      return { open: "do {", close: "} while (cond());" };
    case "forof":
      return { open: "for (const x of xs) {", close: "}" };
    case "forin":
      return { open: "for (const k in xs) {", close: "}" };
  }
}

/**
 * Expected: a Finding exists iff walking outward from the catch clause, the nearest
 * ancestor among {loop body, function boundary} is a function boundary.
 * The catch sits inside `try { risky(); } catch ... { }` which is placed directly
 * in the innermost layer's body (the try block is a statement of that body, so the
 * catch clause is a direct child of the try statement, not of the loop body).
 *
 * Per Requirement 2.3 a catch whose nearest ancestor is a loop body yields no Finding;
 * the innermost layer therefore decides, and the function layer always yields one.
 */
function expectedFinding(stack: readonly Layer[]): boolean {
  const innermost = stack[stack.length - 1];
  return innermost === undefined || innermost.kind === "fn";
}

function buildSource(stack: readonly Layer[], kind: Content, binding: boolean): string {
  const clause = binding ? "catch (e)" : "catch";
  const block = kind === "comment" ? "{ /* ignored */ }" : "{}";
  let inner = `try { risky(); } ${clause} ${block}`;
  let fnIndex = 0;
  for (let i = stack.length - 1; i >= 0; i--) {
    const l = stack[i]!;
    if (l.kind === "loop") {
      const { open, close } = openLoop(l.loop);
      inner = `${open}\n${inner}\n${close}`;
    } else {
      fnIndex += 1;
      inner = `const inner${fnIndex} = () => {\n${inner}\n};\ninner${fnIndex}();`;
    }
  }
  return [
    "declare function risky(): void;",
    "declare function cond(): boolean;",
    "declare const xs: number[];",
    "function target() {",
    inner,
    "}",
    "",
  ].join("\n");
}

describe("Feature: new-remediation-rules, Property 4: Empty-catch detection respects loop adjacency and function boundaries", () => {
  it("reports an EMPTY_CATCH finding iff the nearest ancestor boundary is a function, not a loop body", async () => {
    await fc.assert(
      fc.asyncProperty(layers, content, withBinding, async (stack, kind, binding) => {
        const source = buildSource(stack, kind, binding);
        const findings = await scanCategory(source, "EMPTY_CATCH");

        // Loops/arrow functions wrapping the try statement: the catch clause is a child of the
        // try statement, so only the enclosing boundary kind on the innermost layer matters.
        const expected = expectedFinding(stack) ? 1 : 0;
        expect(findings).toHaveLength(expected);
        for (const finding of findings) {
          expect(finding.severity).toBe("MEDIUM");
        }
      }),
      { numRuns: RUNS }
    );
  });
});

