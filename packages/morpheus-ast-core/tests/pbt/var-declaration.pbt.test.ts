/**
 * tests/pbt/var-declaration.pbt.test.ts
 *
 * Feature: new-remediation-rules, Property 8: Use-before-declaration skips only the affected declaration
 *
 * **Validates: Requirements 3.5, 3.6, 3.10**
 */
import * as fc from "fast-check";
import { RUNS } from "./helpers/new-rules-gen.js";
import { analyseTarget } from "./helpers/var-target.js";

const NAME_POOL = ["a", "b", "c", "d", "e", "f1", "g1", "h1"] as const;

type Scenario = {
  /** Name referenced before its own `var` statement. */
  readonly lateName: string;
  /** Independently safe declarations, each a distinct name different from lateName. */
  readonly safeNames: readonly string[];
  /** Index (0..safeNames.length) at which the late declaration is inserted among the safe ones. */
  readonly insertAt: number;
  /** Whether the late name is read (true) or assigned (false) before it is declared. */
  readonly readEarly: boolean;
};

const scenario: fc.Arbitrary<Scenario> = fc
  .tuple(fc.constantFrom(...NAME_POOL), fc.uniqueArray(fc.constantFrom(...NAME_POOL), { minLength: 1, maxLength: 5 }))
  .chain(([lateName, names]) => {
    const safeNames = names.filter((n) => n !== lateName);
    return fc
      .tuple(fc.integer({ min: 0, max: safeNames.length }), fc.boolean())
      .map(([insertAt, readEarly]) => ({ lateName, safeNames, insertAt, readEarly }));
  })
  .filter((s) => s.safeNames.length >= 1);

function buildSource(s: Scenario): string {
  const lines: string[] = [];
  const safe = s.safeNames.map((n, i) => [`  var ${n} = ${i + 1};`, `  sink(${n});`]);
  const late = [`  var ${s.lateName} = 0;`, `  sink(${s.lateName});`];
  const early = s.readEarly ? `  sink(${s.lateName});` : `  ${s.lateName} = 9;`;
  lines.push(early);
  const ordered = [...safe.slice(0, s.insertAt), late, ...safe.slice(s.insertAt)];
  for (const pair of ordered) lines.push(...pair);
  return ["declare function sink(n: unknown): void;", "function target() {", ...lines, "}", ""].join("\n");
}

describe("Feature: new-remediation-rules, Property 8: Use-before-declaration skips only the affected declaration", () => {
  it("emits no Finding for the used-before-declared var and one for every other safe var", async () => {
    await fc.assert(
      fc.asyncProperty(scenario, async (s) => {
        const { fn, findings } = await analyseTarget(buildSource(s));

        const factNames = fn.varDeclarations.flatMap((d) => d.names);
        expect(factNames).not.toContain(s.lateName);
        expect([...factNames].sort()).toEqual([...s.safeNames].sort());

        expect(findings).toHaveLength(s.safeNames.length);
      }),
      { numRuns: RUNS }
    );
  });
});

