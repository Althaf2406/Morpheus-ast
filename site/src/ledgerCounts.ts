import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface LedgerCounts {
  readonly featureSpecs: number;
  readonly bugfixSpecs: number;
  readonly steering: number;
  readonly hookFiles: number;
  readonly commandHooks: number;
  readonly agentHooks: number;
  readonly testFiles: number;
  readonly fastCheckFiles: number;
}

const SKIP = new Set(["node_modules", "dist", ".git"]);
const TEST_FILE = /\.test\.tsx?$/;

function walkTests(dir: string, out: string[]): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkTests(full, out);
    else if (entry.isFile() && TEST_FILE.test(entry.name)) out.push(full);
  }
  return out;
}

interface HookFile {
  readonly hooks?: readonly { readonly action?: { readonly type?: string } }[];
}

/** Recomputes every Ledger count from the repository at `root`. */
export function computeLedgerCounts(root: string): LedgerCounts {
  const specs = join(root, ".kiro", "specs");
  const featureSpecs = readdirSync(specs, { withFileTypes: true }).filter(
    (e) => e.isDirectory() && e.name !== "bugfixes",
  ).length;
  const bugfixSpecs = readdirSync(join(specs, "bugfixes")).filter((n) =>
    /^bugfix-.*\.md$/.test(n),
  ).length;
  const steering = readdirSync(join(root, ".kiro", "steering")).filter((n) => n.endsWith(".md")).length;
  const hooksDir = join(root, ".kiro", "hooks");
  const hookNames = readdirSync(hooksDir).filter((n) => n.endsWith(".json"));
  const types = hookNames.flatMap((n) => {
    const parsed = JSON.parse(readFileSync(join(hooksDir, n), "utf8")) as HookFile;
    return (parsed.hooks ?? []).map((h) => h.action?.type);
  });
  const tests = walkTests(root, []);
  return {
    featureSpecs,
    bugfixSpecs,
    steering,
    hookFiles: hookNames.length,
    commandHooks: types.filter((t) => t === "command").length,
    agentHooks: types.filter((t) => t === "agent").length,
    testFiles: tests.length,
    fastCheckFiles: tests.filter((f) => readFileSync(f, "utf8").includes("fast-check")).length,
  };
}
