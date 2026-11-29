/**
 * tests/pbt/topology.ids.pbt.test.ts
 *
 * Property 10: deterministic IDs are unchanged by the file split.
 * Expected literals were captured from the pre-split topology compiler (git HEAD).
 *
 * **Validates: Requirements 4.2**
 */
import * as fc from "fast-check";
import { createEngine } from "../../src/index.js";
import type { TopologyGraph, VirtualFile } from "../../src/contracts.js";

const engine = createEngine();

const FILES: readonly VirtualFile[] = [
  {
    filePath: "src/a.ts",
    sourceText:
      "export function alpha() { return beta(); }\nfunction beta() { return gamma(); }\nfunction gamma() { return alpha(); }\nconst arrow = () => alpha();\n",
  },
  {
    filePath: "src/b.ts",
    sourceText: "import { alpha } from './a';\nexport function delta() { return alpha(); }\nclass K { m() { return delta(); } }\n",
  },
];

const EXPECTED_FUNCTION_IDS = [
  "fn:src/a.ts:0:alpha",
  "fn:src/a.ts:1:beta",
  "fn:src/a.ts:2:gamma",
  "fn:src/a.ts:3:arrow",
  "fn:src/b.ts:0:delta",
  "fn:src/b.ts:1:m",
];
const EXPECTED_MODULE_IDS = ["module:src/a.ts", "module:src/b.ts"];
const EXPECTED_EDGE_IDS = ["edge:0", "edge:1", "edge:2", "edge:3", "edge:4", "edge:5"];

async function graphOf(files: readonly VirtualFile[]): Promise<TopologyGraph> {
  const parsed = await engine.parseSourceFiles({ filePaths: [], virtualFiles: files, includeSourceText: true });
  return engine.buildTopologyGraph(parsed.files);
}

describe("Property 10: deterministic topology IDs are unchanged", () => {
  it("matches the pre-split literals on the fixed corpus", async () => {
    const g = await graphOf(FILES);
    expect(g.functions.map((f) => f.id)).toEqual(EXPECTED_FUNCTION_IDS);
    expect(g.modules.map((m) => m.id)).toEqual(EXPECTED_MODULE_IDS);
    expect(g.edges.map((e) => e.id)).toEqual(EXPECTED_EDGE_IDS);
  });

  it("is stable across repeated builds", async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 1, max: 3 }), async () => {
        const g = await graphOf(FILES);
        expect(g.functions.map((f) => f.id)).toEqual(EXPECTED_FUNCTION_IDS);
        expect(g.edges.map((e) => e.id)).toEqual(EXPECTED_EDGE_IDS);
      }),
      { numRuns: 5 },
    );
  });
});
