# Implementation Plan: morpheus-cli

## Overview

Implementation language: TypeScript (strict, ESM, Node 20+), matching the design. The CLI is a dependency-free workspace package at `packages/morpheus-cli`. It reaches the core only through `contracts` and the public entry (`createEngine`). Every source and test file stays under 150 lines, so each module below gets its own file and its own test file.

Work proceeds bottom-up: scaffolding and boundary enforcement, pure helpers, loaders, scan pipeline and renderers, fix and bugfix, command wiring and entry point, then root scripts, docs and a final verification.

## Tasks

- [x] 1. Scaffold the `packages/morpheus-cli` package
  - Create `packages/morpheus-cli/package.json`: name `morpheus-cli`, `"type": "module"`, `bin: { "morpheus": "dist/index.js" }`, `engines.node >=20`, no `dependencies` entries, `morpheus-ast-core` as a `workspace:*` devDependency, devDependencies `vitest`, `fast-check`, `typescript`, `@types/node` (pin versions to match the core where shared), scripts `build`, `typecheck`, `test`, `clean`.
  - Create `tsconfig.json` (`strict: true`, ESM/NodeNext, `outDir: dist`, `rootDir: src`) and a test tsconfig or `include` that covers `tests/`; add `vitest.config.ts`.
  - Create empty module directories and a stub `src/index.ts` that begins with `#!/usr/bin/env node`. Confirm the build keeps the shebang as the first line of `dist/index.js`.
  - Confirm how `contracts` types resolve from the CLI (the core `exports` map currently exposes only `.`). If `morpheus-ast-core/contracts` is not importable, re-export the contract types type-only from the core public entry or add a `./contracts` export. Either way, change nothing that breaks the core's own boundary or vocabulary rules.
  - Run `pnpm install` to link the workspace package.
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 13.1, 14.1_

- [x] 2. Extend the boundary checker for the CLI
  - [x] 2.1 Add CLI rules to `scripts/check-boundaries.mjs`
    - R6: any file under `packages/morpheus-cli/src` or `tests` that imports a `morpheus-ast-core` path must import only the bare `morpheus-ast-core` entry, `src/index`, `src/contracts`, or `morpheus-ast-core/contracts`. Any other core path is a violation.
    - R7: extend the R1 walk so a core file importing `packages/morpheus-cli` or `morpheus-cli` is a violation.
    - R8: apply the existing `any`-type scan to `packages/morpheus-cli/src` and `tests`.
    - Leave R1 to R5 behavior unchanged, including R5 vocabulary checks in the core. Keep the script plain Node with no dependencies.
    - _Requirements: 1.4, 1.5, 1.6, 1.7, 1.3_

  - [x] 2.2 Write tests for the new boundary rules
    - Add a Vitest test in `packages/morpheus-cli/tests/boundaries.test.ts` that runs the checker against temporary fixture trees (CLI importing `morpheus-ast-core/src/parser/x` fails, CLI importing contracts passes, core importing the CLI fails, core vocabulary still fails). If the script cannot target a fixture root, add a small `ROOT` override via environment variable.
    - _Requirements: 1.5, 1.6, 1.7_

- [x] 3. Implement shared foundations
  - [x] 3.1 Implement `cli/errors.ts` and `scan/gating.ts`
    - `CliUsageError` with `exitCode: 2`. `Threshold`, `severityRank`, `thresholdRank`, `decideExitCode` (returns only 0 or 1 with `countAtOrAbove`).
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

  - [x] 3.2 Implement `style/color.ts` and `style/severityColor.ts`
    - `shouldColor(env, { noColor, json })` is false when `NO_COLOR` is non-empty, `--no-color` is set, or `--json` is set. `ansi(code, text, enabled)` is the identity when disabled. Map each severity to an ANSI color.
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

  - [x] 3.3 Implement `loading/tokenRedaction.ts` and `target/classify.ts`
    - `redact(text, secret)` replaces every occurrence of a non-empty secret with `***`. `classifyTarget(value, pathExists)` returns local first, then remote for `owner/repo` or a `github.com` URL, else local. Use the engine's repository-reference parsing through an injected function, not a core internal import.
    - _Requirements: 5.1, 5.2, 5.5_

  - [x] 3.4 Write property test for color gating
    - **Property 4: Color is disabled by any disabling signal and only by one**
    - **Validates: Requirements 3.1, 3.2, 3.3, 3.4**

- [x] 4. Implement argument parsing and help
  - [x] 4.1 Implement `cli/parseArgs.ts` and `cli/help.ts`
    - `parseScanArgs`, `parseFixArgs`, `parseBugfixArgs` on `node:util` `parseArgs` with strict mode; unknown tokens and missing positionals become `CliUsageError` naming the token. `parseThreshold` and `parseMaxFiles` (integer 1 to 500) throw with the accepted values or range. `--help` and `--version` short-circuit before positional checks. Help text for the top level and per command, with options and examples. Defaults: scan target `.`, `bugfix` output `bugfix.md`.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 3.3, 3.4, 12.2, 12.3_

  - [x] 4.2 Write unit tests for argument parsing
    - Cover valid, missing-positional and unknown-option cases for each command, `--help` per command, `--version`, and bad `--fail-on` and `--max-files` values.
    - _Requirements: 14.3, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8_

  - [x] 4.3 Write property tests for argument validation
    - **Property 1: Unknown command or option names the offending token and exits 2**
    - **Property 2: Fail-on threshold validation accepts exactly the four named values**
    - **Property 3: Max-files validation accepts exactly the integers 1 to 500**
    - **Validates: Requirements 2.5, 2.7, 2.8**

- [x] 5. Implement target loading
  - [x] 5.1 Implement `loading/localLoader.ts`
    - Recursive walk with `node:fs/promises` for `.ts`, `.tsx`, `.js`, `.jsx`, passing candidates to `engine.loadCode`. Map `ENOENT`/`EACCES` on the root to `CliUsageError` naming the path. Zero eligible files raises `CliUsageError` with a "no analyzable files" message. Add pure `applyFileLimit(loaded, maxFiles)` that re-applies the file cap and labels excess files with the loader's over-limit reason (default 60, up to 500).
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9_

  - [x] 5.2 Implement `loading/remoteLoader.ts`
    - `buildAuthFetch(token)` adds a bearer `authorization` header only for a non-empty token. `loadRemoteTarget` calls `engine.fetchGitHubRepository(ref, fetchFn)` and maps error kinds: rate limit without token (mention `GITHUB_TOKEN`), rate limit with token, and any other failure with its reason. All become `CliUsageError`, and none of the messages include the token.
    - _Requirements: 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9_

  - [x] 5.3 Write unit tests for the loaders
    - Nonexistent root, empty-after-filtering directory, `--max-files` smaller and larger than the eligible count, one example per remote error kind.
    - _Requirements: 4.5, 4.6, 4.7, 4.8, 4.9, 5.7, 5.8, 5.9_

  - [x] 5.4 Write property tests for token handling
    - **Property 7: The GitHub auth header is present if and only if a non-empty token is supplied**
    - **Property 8: GITHUB_TOKEN never appears in any emitted text**
    - Include a test that drives a failing and a rate-limited fetch with a token set and asserts the token appears in no stdout, stderr or error message.
    - **Validates: Requirements 5.4, 5.5, 5.6, 14.9**

  - [x] 5.5 Write property test for target classification
    - **Property 6: Target classification matches exactly one kind, local before remote**
    - **Validates: Requirements 5.1, 5.2**

- [x] 6. Implement the scan pipeline and renderers
  - [x] 6.1 Implement `scan/ordering.ts` and `scan/topFunctions.ts`
    - `compareFindings`: severity descending, then file path ascending, then start line ascending. `topFunctions`: top `min(5, n)` by blast-radius score for an `UNCAUGHT_EXCEPTION` fault, highest first.
    - _Requirements: 6.3, 6.6, 6.7, 7.5_

  - [x] 6.2 Implement `scan/runScan.ts`
    - Load (local or remote), `parseSourceFiles`, `buildTopologyGraph`, `runSecurityScan`, `planRemediation` per finding for the fix-available set, top functions, totals and engine name and version read from the core's `package.json`. Use the core's `findingId` unchanged.
    - _Requirements: 6.1, 6.2, 6.5, 6.6, 9.1, 4.4_

  - [x] 6.3 Implement `scan/humanReport.ts`
    - Header with engine name and version, summary line, findings table (id, colored severity, category, function, `file:line`, reason, "fix available" marker), top-5 list, skipped-file list, and the no-findings line.
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 4.4_

  - [x] 6.4 Implement `scan/jsonReport.ts`
    - Single document with `schemaVersion`, `engine`, `summary`, `skipped`, `findings` (with `fixAvailable`), `topFunctions`, in fixed key order, using `compareFindings`, and no duration field.
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

  - [x] 6.5 Write property tests for severity gating
    - **Property 14: Exit code is 1 if and only if some finding meets or exceeds the threshold**
    - **Property 15: A usage or load error never produces exit code 1**
    - **Validates: Requirements 8.1, 8.2, 8.3, 8.4, 8.5, 14.4**

  - [x] 6.6 Write tests for JSON output shape
    - **Property 12: JSON output is exactly one document with a fixed key set and order**
    - **Property 13: JSON output is deterministic for a fixed scan result**
    - Assert top-level and nested key order, integer `schemaVersion`, and byte-identical output on repeated serialization.
    - **Validates: Requirements 7.1, 7.2, 7.3, 7.4, 7.6, 14.5**

  - [x] 6.7 Write property tests for report content
    - **Property 5: Every Skipped_File from the Loader appears once in the Scan_Report, unmodified**
    - **Property 9: The findings table and JSON findings array share one total order**
    - **Property 10: The "fix available" marker tracks Remediation_Plan presence exactly**
    - **Property 11: Top riskiest functions are the highest-scoring min(5, n)**
    - **Property 16: The finding id shown in output is always the Core's id, unmodified**
    - **Validates: Requirements 4.4, 6.3, 6.5, 6.6, 6.7, 7.2, 7.5, 9.1**

- [x] 7. Implement the fix command logic
  - [x] 7.1 Implement `fix/planAll.ts` and `fix/dryRun.ts`
    - `planAllFixes` keeps only findings with a non-null plan. `renderDryRun` calls `engine.applyMutationToText` in memory, then `engine.computeMutationDiff` on the rollback record, renders hunks, reports the no-fixes message, and returns the fix count. It takes no file-system handle.
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

  - [x] 7.2 Implement `fix/writeFix.ts`
    - Process files in path order. Skip a file whose on-disk fingerprint differs from the scan-time fingerprint and keep going. Apply each file's plan as a single batch through the engine mutator, write it, and print the before and after fingerprints. On any failure, restore every file already written (rewriting the stored original text or using the engine's rollback), report each restored file, report any file whose own restore fails, and return a failure outcome that maps to exit code 2.
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7_

  - [x] 7.3 Write dry-run tests
    - **Property 18: Dry-run diffs correspond exactly to findings with a Remediation_Plan**
    - **Property 19: Dry run never touches the file system**
    - Create files in a temporary directory, run the dry-run path, and assert content and mtime are unchanged.
    - **Validates: Requirements 10.1, 10.2, 10.3, 10.5, 14.6**

  - [x] 7.4 Write the rollback test
    - **Property 21: A failure at any point during `--write` restores every previously written file byte-for-byte**
    - Use a temporary directory with several files, inject a failure (on read, apply and write) at each index, and assert every file is byte-identical afterward, each earlier file appears in the restored list, and the outcome maps to exit code 2. Add one case where a restore itself fails.
    - **Validates: Requirements 11.4, 11.5, 11.6, 14.7**

  - [x] 7.5 Write property tests for write behavior
    - **Property 20: Fingerprint-before and fingerprint-after are printed and differ exactly when the mutation changed the text**
    - **Property 22: A file whose source changed since the scan is skipped, not mutated, and does not block other files**
    - **Validates: Requirements 11.2, 11.7**

- [x] 8. Implement the bugfix command logic
  - [x] 8.1 Implement `bugfix/runBugfix.ts`
    - Select the finding by `findingId` (throw `CliUsageError` naming the id if absent). Build the fault result with `injectFault` (UNCAUGHT_EXCEPTION) when the finding has a function id, else a zero-blast-radius stand-in. Write `generateBugfixMarkdown(generateBugfixSpec(...))` verbatim to the `-o` file or `bugfix.md`. Print the path written, and map write failures to `CliUsageError` naming path and reason.
    - _Requirements: 9.3, 9.4, 12.1, 12.2, 12.3, 12.4, 12.5_

  - [x] 8.2 Write tests for the bugfix command
    - **Property 17: Bugfix selection finds the unique matching finding or fails naming the id**
    - **Property 23: The written bugfix markdown is exactly the Core's rendering**
    - Unit cases for `-o`, the default path, and a write failure.
    - **Validates: Requirements 9.3, 9.4, 12.1, 12.2, 12.3, 12.5**

- [x] 9. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 10. Wire commands and the entry point
  - [x] 10.1 Implement `commands/scan.ts`, `commands/fix.ts`, `commands/bugfix.ts`
    - Each parses its options, classifies the target, calls the modules above, and returns an exit code. `fix` rejects a remote target before any loading. `scan` honors `--json`, `--fail-on` and `--max-files`, and prints the at-or-above count when gating fails.
    - _Requirements: 4.1, 5.10, 6.1, 7.1, 8.1, 8.4, 10.1, 11.1, 12.1_

  - [x] 10.2 Implement `src/index.ts`
    - Shebang entry. Resolve `--version`, top-level `--help` and the command name, call `createEngine()` once, and pass the engine down. Route every stdout and stderr write through `redact` with `GITHUB_TOKEN`. A single `try/catch` maps `CliUsageError` and unexpected errors to exit code 2. Set `process.exitCode`.
    - _Requirements: 1.4, 2.2, 2.3, 2.5, 3.2, 5.5, 8.5_

  - [x] 10.3 Write the end-to-end and determinism tests
    - Write the core's sample repository to a temporary directory and run `scan` against it (human and `--json`), asserting a clean run and the expected finding categories. Scan the sample twice and assert identical `findingId` lists in value and order (the Requirement 9.2 regression guard).
    - _Requirements: 14.8, 9.2, 9.1_

- [x] 11. Add root scripts
  - Edit the root `package.json`: add `build:cli` (`pnpm --filter morpheus-cli run build`), add `morpheus` (`node packages/morpheus-cli/dist/index.js`) with forwarded arguments, and extend `test` to include `morpheus-cli` alongside the existing filters. Confirm the recursive `typecheck` and `build` scripts pick up the new package, and that building the CLI first builds the core's `dist` when needed.
  - _Requirements: 13.1, 13.2, 13.3, 14.2_

- [x] 12. Add the CI example
  - Create `docs/ci-example.yml`, a GitHub Actions workflow example that checks out, sets up Node 20 and pnpm, installs, builds the core and CLI, and runs `morpheus scan . --fail-on high`. Do not place it under `.github/workflows`.
  - _Requirements: 13.4_

- [x] 13. Add the README section
  - Add a section titled "Headless: the morpheus CLI" to `README.md` with three example commands (`scan`, `fix`, `bugfix`) and sample output captured from a real run. Describe it as "the skeleton also runs headless" and do not call it a third Skeleton Crew app. Add `packages/morpheus-cli` to the project structure listing.
  - _Requirements: 13.5, 13.6_

- [x] 14. Final verification
  - Run `pnpm run lint:boundaries`, `pnpm run typecheck` and `pnpm run test` from the repository root, and fix any failure. Confirm every CLI source and test file is under 150 lines, the CLI `package.json` has no `dependencies`, and `dist/index.js` starts with the shebang after `pnpm run build:cli`.
  - _Requirements: 14.10, 1.2, 1.3, 1.8, 13.1_

## Notes

- All test sub-tasks are required; none are marked optional.
- Design deviation: the design says `scripts/check-boundaries.mjs` is not modified. Requirements 1.5 and 1.6 require the checker to flag CLI and core import violations, so task 2.1 extends it. Existing rules R1 to R5 stay as they are.
- Property tests use fast-check with at least 100 iterations, except temporary-directory tests, which use fewer. Tag each with `Feature: morpheus-cli, Property N`.
- Files that touch the same source file are in different waves of the dependency graph.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "3.1", "3.2", "3.3", "11", "12"] },
    { "id": 2, "tasks": ["2.2", "3.4", "4.1", "5.1", "5.2", "6.1"] },
    { "id": 3, "tasks": ["4.2", "4.3", "5.3", "5.4", "5.5", "6.2", "6.3", "6.4", "7.1"] },
    { "id": 4, "tasks": ["6.5", "6.6", "6.7", "7.2", "7.3", "8.1"] },
    { "id": 5, "tasks": ["7.4", "7.5", "8.2"] },
    { "id": 6, "tasks": ["9"] },
    { "id": 7, "tasks": ["10.1"] },
    { "id": 8, "tasks": ["10.2"] },
    { "id": 9, "tasks": ["10.3", "13"] },
    { "id": 10, "tasks": ["14"] }
  ]
}
```
