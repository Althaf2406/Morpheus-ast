/**
 * tests/pbt/var-declaration-duplicates.pbt.test.ts
 *
 * Property 18: Name declared with var more than once yields no Finding
 *
 * **Validates: Requirements 3.9, 3.10, 5.7**
 */
import * as fc from "fast-check";
import { createEngine } from "../../src/index.js";
const engine = createEngine();
const RUNS = Math.max(100, Number(process.env["FC_RUNS"] ?? "100"));
const NAME_POOL = ["a", "b", "c", "d", "e", "f1", "g1", "h1"] as const;
const SITE_KINDS = ["function", "if", "else", "while", "bare", "for", "forIn", "forOf"] as const;
type SiteKind = (typeof SITE_KINDS)[number];

function siteLines(kind: SiteKind, name: string, n: number): string[] {
  switch (kind) {
    case "function":
      return [`  var ${name} = ${n};`];
    case "if":
      return ["  if (cond) {", `    var ${name} = ${n};`, "  }"];
    case "else":
      return ["  if (cond) {", "    sink(0);", "  } else {", `    var ${name} = ${n};`, "  }"];
    case "while":
      return ["  while (cond) {", `    var ${name} = ${n};`, "    break;", "  }"];
    case "bare":
      return ["  {", `    var ${name} = ${n};`, "  }"];
    case "for":
      return [`  for (var ${name} = 0; ${name} < 2; ${name}++) {`, "    sink(0);", "  }"];
    case "forIn":
      return [`  for (var ${name} in bag) {`, "    sink(0);", "  }"];
    case "forOf":
      return [`  for (var ${name} of list) {`, "    sink(0);", "  }"];
  }
}

type Scenario = {
  /** Names each declared with `var` two or more times; every entry lists the declaration site kinds. */
  readonly duplicates: readonly { readonly name: string; readonly sites: readonly SiteKind[] }[];
  /** Independently safe names, distinct from every duplicated name. */
  readonly safeNames: readonly string[];
};

const scenario: fc.Arbitrary<Scenario> = fc
  .uniqueArray(fc.constantFrom(...NAME_POOL), { minLength: 1, maxLength: 6 })
  .chain((names) =>
    fc.integer({ min: 1, max: Math.min(2, names.length) }).chain((dupCount) => {
      const dupNames = names.slice(0, dupCount);
      const safeNames = names.slice(dupCount);
      return fc
        .array(fc.array(fc.constantFrom(...SITE_KINDS), { minLength: 2, maxLength: 3 }), {
          minLength: dupCount,
          maxLength: dupCount,
        })
        .map((sitesPerName) => ({
          duplicates: dupNames.map((name, i) => ({ name, sites: sitesPerName[i] ?? [] })),
          safeNames,
        }));
    })
  );

function buildSource(s: Scenario): string {
  const body: string[] = [];
  let counter = 1;
  for (const dup of s.duplicates) {
    for (const kind of dup.sites) body.push(...siteLines(kind, dup.name, counter++));
  }
  for (const name of s.safeNames) body.push(`  var ${name} = ${counter++};`, `  sink(${name});`);
  return [
    "declare function sink(n: unknown): void;",
    "declare const cond: boolean;",
    "declare const bag: { k: number };",
    "declare const list: number[];",
    "function target() {",
    ...body,
    "}",
    "",
  ].join("\n");
}

describe("Property 18: Name declared with var more than once yields no Finding", () => {
  it("skips every declaration of a repeated name and still reports every other safe var", async () => {
    await fc.assert(
      fc.asyncProperty(scenario, async (s) => {
        const parsed = await engine.parseSourceFiles({
          filePaths: [],
          virtualFiles: [{ filePath: "a.ts", sourceText: buildSource(s) }],
          includeSourceText: true,
        });
        const graph = await engine.buildTopologyGraph(parsed.files);
        const fn = graph.functions.find((candidate) => candidate.name === "target");
        if (fn === undefined) throw new Error("function target not found");
        const factNames = fn.varDeclarations.flatMap((d) => d.names);
        for (const dup of s.duplicates) expect(factNames).not.toContain(dup.name);
        expect([...factNames].sort()).toEqual([...s.safeNames].sort());
        const findings = (await engine.runSecurityScan(parsed.files)).filter(
          (finding) =>
            finding.category === "VAR_DECLARATION" &&
            finding.range.startIndex >= fn.range.startIndex &&
            finding.range.endIndex <= fn.range.endIndex
        );
        expect(findings).toHaveLength(s.safeNames.length);
      }),
      { numRuns: RUNS }
    );
  });
});
