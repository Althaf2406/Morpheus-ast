#!/usr/bin/env node
/**
 * scripts/check-file-length.mjs
 *
 * Enforces the 150-line limit on every source file under packages/, apps/ and site/.
 * Scanned: .ts and .tsx files. Not scanned: node_modules, dist, __tests__, tests, .git, .turbo
 * directories and any file named *.test.*. There is no allowlist and no ignore comment.
 *
 * Plain Node, no dependencies. Exit code 1 on any violation.
 */

import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const LENGTH_LIMIT = 150;

// LENGTH_ROOT lets tests point the checker at a fixture tree.
const root = process.env.LENGTH_ROOT
  ? resolve(process.env.LENGTH_ROOT)
  : resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SCAN_DIRS = ["packages", "apps", "site"];
const SKIP_DIRS = new Set(["node_modules", "dist", "__tests__", "tests", ".git", ".turbo"]);
const SOURCE_EXT = /\.tsx?$/;
const TEST_FILE = /\.test\.[^./]+$/;

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (SOURCE_EXT.test(name) && !TEST_FILE.test(name)) out.push(full);
  }
  return out;
}

/** Counts lines the way `wc -l` does: a trailing newline does not start an extra line. */
function countLines(text) {
  if (text.length === 0) return 0;
  const newlines = text.split("\n").length - 1;
  return text.endsWith("\n") ? newlines : newlines + 1;
}

const violations = [];
for (const scanDir of SCAN_DIRS) {
  for (const file of walk(join(root, scanDir))) {
    const lineCount = countLines(readFileSync(file, "utf8"));
    if (lineCount > LENGTH_LIMIT) {
      violations.push({ file: relative(root, file).replaceAll("\\", "/"), lineCount });
    }
  }
}

if (violations.length > 0) {
  console.error(`lint:length FAILED (${violations.length} file${violations.length === 1 ? "" : "s"} over ${LENGTH_LIMIT} lines):`);
  for (const v of violations) console.error(`  ${v.file}: ${v.lineCount} lines`);
  process.exit(1);
}
console.log(`lint:length OK: every source file is at most ${LENGTH_LIMIT} lines.`);
