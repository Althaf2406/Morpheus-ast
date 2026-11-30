#!/usr/bin/env node
/**
 * verify-fresh-clone: proves the repository works from a fresh clone with the README commands.
 *
 * Copies every tracked and not-ignored file (no node_modules, no dist) into a temp directory,
 * then runs `pnpm install --frozen-lockfile`, `pnpm run lint`, `pnpm run typecheck` and `pnpm test`
 * there. Exits 0 when every step passes, 1 otherwise. Pass --keep to keep the temp directory.
 */
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const keep = process.argv.includes("--keep");

const STEPS = [
  ["pnpm", ["install", "--frozen-lockfile"]],
  ["pnpm", ["run", "lint"]],
  ["pnpm", ["run", "typecheck"]],
  ["pnpm", ["test"]],
];

function listFiles() {
  const out = spawnSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  if (out.status !== 0) throw new Error(`git ls-files failed: ${out.stderr}`);
  return out.stdout.split("\0").filter((f) => f !== "" && existsSync(join(root, f)));
}

function copyRepo(target) {
  const files = listFiles();
  for (const file of files) {
    const dest = join(target, file);
    mkdirSync(dirname(dest), { recursive: true });
    cpSync(join(root, file), dest);
  }
  return files.length;
}

function main() {
  const target = mkdtempSync(join(tmpdir(), "morpheus-fresh-"));
  const results = [];
  let failed = false;
  try {
    console.log(`Copied ${copyRepo(target)} files to ${target}`);
    for (const [cmd, args] of STEPS) {
      const label = `${cmd} ${args.join(" ")}`;
      console.log(`\n$ ${label}`);
      const started = Date.now();
      const run = spawnSync(cmd, args, { cwd: target, stdio: "inherit", env: { ...process.env, CI: "true" } });
      const ok = run.status === 0;
      results.push({ label, ok, seconds: Math.round((Date.now() - started) / 1000) });
      if (!ok) {
        failed = true;
        break;
      }
    }
  } finally {
    if (keep) console.log(`\nKept ${target}`);
    else rmSync(target, { recursive: true, force: true });
  }
  console.log("\nFresh-clone verification");
  for (const r of results) console.log(`  ${r.ok ? "PASS" : "FAIL"}  ${r.label} (${r.seconds}s)`);
  if (failed || results.length !== STEPS.length) {
    console.error("verify-fresh-clone FAILED");
    process.exit(1);
  }
  console.log("verify-fresh-clone OK: a fresh clone installs, lints, typechecks and tests with no manual build step.");
}

main();
