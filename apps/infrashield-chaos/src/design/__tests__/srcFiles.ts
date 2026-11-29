// --- Test helper: enumerate and read non-test source files under src/ ---
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const SRC_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

const SOURCE_EXT = /\.(ts|tsx|css)$/;
const TEST_FILE = /\.test\.(ts|tsx)$/;

function walk(dir: string, out: string[]): void {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (name === "__tests__" || name === "node_modules") continue;
      walk(full, out);
    } else if (SOURCE_EXT.test(name) && !TEST_FILE.test(name)) {
      out.push(full);
    }
  }
}

/** Source files (ts, tsx, css) under src/, excluding tests; paths relative to src/ with `/`. */
export function listSourceFiles(): string[] {
  const out: string[] = [];
  walk(SRC_DIR, out);
  return out.map((f) => relative(SRC_DIR, f).split("\\").join("/")).sort();
}

export function readSource(relPath: string): string {
  return readFileSync(join(SRC_DIR, relPath), "utf8");
}
