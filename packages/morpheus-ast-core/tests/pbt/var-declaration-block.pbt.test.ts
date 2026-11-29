/**
 * tests/pbt/var-declaration-block.pbt.test.ts
 *
 * Feature: new-remediation-rules, Property 17: Var referenced outside its declaring block yields no Finding
 *
 * **Validates: Requirements 3.8, 3.10, 5.6**
 */
import * as fc from "fast-check";
import { RUNS } from "./helpers/new-rules-gen.js";
import { analyseTarget } from "./helpers/var-target.js";

const NAME_POOL = ["a", "b", "c", "d", "e", "f1", "g1", "h1"] as const;
const BLOCK_KINDS = ["if", "else", "for", "while", "try", "catch", "switch", "bare"] as const;
type BlockKind = (typeof BLOCK_KINDS)[number];

function wrapInBlock(kind: BlockKind, inner: string): string[] {
  switch (kind) {
    case "if":
      return ["  if (cond) {", inner, "  }"];
    case "else":
      return ["  if (cond) {", "    sink(0);", "  } else {", inner, "  }"];
    case "for":
      return ["  for (let i = 0; i < 2; i++) {", inner, "  }"];
    case "while":
      return ["  while (cond) {", inner, "    break;", "  }"];
    case "try":
      return ["  try {", inner, "  } finally {", "    sink(0);", "  }"];
    case "catch":
      return ["  try {", "    sink(0);", "  } catch (err) {", inner, "  }"];
    case "switch":
      return ["  switch (cond) {", "    case 1:", inner, "      break;", "  }"];
    case "bare":
      return ["  {", inner, "  }"];
  }
}

type OutsideScenario = {
  readonly hiddenName: string;
  readonly kind: BlockKind;
  readonly safeNames: readonly string[];
  /** Index among the safe declarations before which the inner block is placed. */
  readonly blockAt: number;
  /** Whether the outside reference is a read (true) or an assignment (false). */
  readonly readOutside: boolean;
};

const outsideScenario: fc.Arbitrary<OutsideScenario> = fc
  .tuple(
    fc.constantFrom(...NAME_POOL),
    fc.constantFrom(...BLOCK_KINDS),
    fc.uniqueArray(fc.constantFrom(...NAME_POOL), { minLength: 0, maxLength: 5 })
  )
  .chain(([hiddenName, kind, names]) => {
    const safeNames = names.filter((n) => n !== hiddenName);
    return fc
      .tuple(fc.integer({ min: 0, max: safeNames.length }), fc.boolean())
      .map(([blockAt, readOutside]) => ({ hiddenName, kind, safeNames, blockAt, readOutside }));
  });

function buildOutsideSource(s: OutsideScenario): string {
  const safe = s.safeNames.map((n, i) => [`  var ${n} = ${i + 1};`, `  sink(${n});`]);
  const inner = `    var ${s.hiddenName} = 0;`;
  const block = wrapInBlock(s.kind, inner);
  const outside = s.readOutside ? `  sink(${s.hiddenName});` : `  ${s.hiddenName} = 9;`;
  const body: string[] = [];
  safe.slice(0, s.blockAt).forEach((p) => body.push(...p));
  body.push(...block, outside);
  safe.slice(s.blockAt).forEach((p) => body.push(...p));
  return [
    "declare function sink(n: unknown): void;",
    "declare const cond: boolean;",
    "function target() {",
    ...body,
    "}",
    "",
  ].join("\n");
}

describe("Feature: new-remediation-rules, Property 17: Var referenced outside its declaring block yields no Finding", () => {
  it("skips the block-scoped-use var without throwing and still reports every other safe var", async () => {
    await fc.assert(
      fc.asyncProperty(outsideScenario, async (s) => {
        const { fn, findings } = await analyseTarget(buildOutsideSource(s));

        const factNames = fn.varDeclarations.flatMap((d) => d.names);
        expect(factNames).not.toContain(s.hiddenName);
        expect([...factNames].sort()).toEqual([...s.safeNames].sort());

        expect(findings).toHaveLength(s.safeNames.length);
      }),
      { numRuns: RUNS }
    );
  });
});

