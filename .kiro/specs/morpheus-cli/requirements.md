# Requirements Document

## Introduction

The morpheus CLI is a terminal-only consumer of the headless Morpheus engine. It lives in a new workspace package, `packages/morpheus-cli` (package name `morpheus-cli`, binary `morpheus`), and shows that the core runs without a UI and can gate builds in CI. It is not a third Skeleton Crew app. The README presents it as "the skeleton also runs headless".

The CLI provides three commands: `scan`, `fix` and `bugfix`. It is written in TypeScript with `strict: true`, targets Node 20 or later, uses ESM, and has no runtime dependencies. It reaches the core only through the core's public entry (`contracts` types and `createEngine`).

## Glossary

- **CLI**: The `morpheus-cli` package and its `morpheus` executable.
- **Engine**: The object returned by `createEngine()` from the core's public entry.
- **Core**: The package `packages/morpheus-ast-core`.
- **Boundary_Checker**: The script `scripts/check-boundaries.mjs`, run through `pnpm run lint:boundaries`.
- **Loader**: The core code-loading logic that applies file eligibility filters and file-count limits to candidate files.
- **Finding**: A `SecurityScanResult` produced by the Engine, identified by its `findingId`.
- **Severity**: One of `CRITICAL`, `HIGH`, `MEDIUM`, `LOW`, `INFO`.
- **Threshold**: The value of `--fail-on`: `low`, `medium`, `high` or `critical`.
- **Remediation_Plan**: A non-null result of `planRemediation` for a Finding.
- **Local_Target**: A scan target that is a file system path.
- **Remote_Target**: A scan target of the form `owner/repo` or a `github.com` URL.
- **Skipped_File**: A candidate file the Loader excluded, reported with its skip reason.
- **Fingerprint**: The SHA-256 of file text as 64 lowercase hex characters, from the Engine's fingerprint function.
- **Rollback_Record**: The `RollbackRecord` the Engine's mutator returns for a mutation.
- **Scan_Report**: The data produced by a scan, rendered as human text or as JSON.
- **Exit_Code**: The process exit status: 0 success, 1 findings at or above the Threshold, 2 usage or load error.

## Requirements

### Requirement 1: Package structure and dependency boundaries

**User Story:** As a maintainer, I want the CLI to follow the Skeleton Crew isolation rules, so that the core stays UI-agnostic.

#### Acceptance Criteria

1. THE CLI SHALL be a workspace package at `packages/morpheus-cli` with name `morpheus-cli`, bin entry `morpheus`, `"type": "module"`, and `engines.node` set to `>=20`.
2. THE CLI SHALL declare zero entries under `dependencies` in its `package.json`.
3. THE CLI SHALL compile with TypeScript `strict: true` and contain no use of the type `any`.
4. THE CLI SHALL import from the Core only through the `contracts` module and the Core public entry used to call `createEngine()`.
5. WHEN the Boundary_Checker runs, THE Boundary_Checker SHALL report a violation for any CLI source file that imports a Core module other than `contracts` or the public entry.
6. WHEN the Boundary_Checker runs, THE Boundary_Checker SHALL report a violation for any Core file that imports from `packages/morpheus-cli`.
7. WHEN the Boundary_Checker runs, THE Boundary_Checker SHALL continue to report any application vocabulary found in Core identifiers or comments (rule R5).
8. THE CLI SHALL keep every source and test file under 150 lines.

### Requirement 2: Argument parsing and help

**User Story:** As a CLI user, I want predictable arguments and built-in help, so that I can use each command without reading source.

#### Acceptance Criteria

1. THE CLI SHALL parse arguments with `node:util` `parseArgs`.
2. WHEN the user passes `--version`, THE CLI SHALL print the CLI version and exit with Exit_Code 0.
3. WHEN the user passes `--help` with no command, THE CLI SHALL print usage for all commands and exit with Exit_Code 0.
4. WHEN the user passes `--help` after a command name, THE CLI SHALL print the usage, options and examples of that command and exit with Exit_Code 0.
5. IF the user passes an unknown command or an unknown option, THEN THE CLI SHALL print a message naming the unknown token and exit with Exit_Code 2.
6. IF a required positional argument is missing, THEN THE CLI SHALL print a message naming the missing argument and exit with Exit_Code 2.
7. IF the value of `--fail-on` is not one of `low`, `medium`, `high` or `critical`, THEN THE CLI SHALL print the accepted values and exit with Exit_Code 2.
8. IF the value of `--max-files` is not an integer from 1 to 500, THEN THE CLI SHALL print the accepted range and exit with Exit_Code 2.

### Requirement 3: Output styling

**User Story:** As a CI user, I want to control color output, so that logs stay readable.

#### Acceptance Criteria

1. THE CLI SHALL style human output with ANSI escape codes only.
2. WHERE the environment variable `NO_COLOR` is set to a non-empty value, THE CLI SHALL emit no ANSI escape codes.
3. WHERE the `--no-color` option is passed, THE CLI SHALL emit no ANSI escape codes.
4. WHERE the `--json` option is passed, THE CLI SHALL emit no ANSI escape codes.

### Requirement 4: Local scan loading

**User Story:** As a developer, I want `scan` to load my source files from disk with the same rules as the app's bring-your-own-code feature, so that results are consistent across consumers.

#### Acceptance Criteria

1. WHEN the user runs `morpheus scan` without a path, THE CLI SHALL scan the current directory.
2. WHEN a Local_Target is scanned, THE CLI SHALL read candidate files with the extensions `.ts`, `.tsx`, `.js` and `.jsx` recursively from disk and pass them to the Loader.
3. THE CLI SHALL apply the Loader's filters and limits, which skip `node_modules`, `dist`, `build`, `.d.ts` files, test files and fixture files.
4. WHEN files are skipped, THE CLI SHALL report each Skipped_File with its path and skip reason in the Scan_Report.
5. THE CLI SHALL limit analysis to the Loader's default of 60 files.
6. WHERE `--max-files <n>` is passed with an integer from 1 to 500, THE CLI SHALL raise the file limit to `n`.
7. IF the number of eligible files exceeds the file limit, THEN THE CLI SHALL report the excess files as Skipped_Files with the Loader's over-limit reason.
8. IF the Local_Target does not exist or cannot be read, THEN THE CLI SHALL print a message naming the path and exit with Exit_Code 2.
9. IF the Local_Target contains no eligible files, THEN THE CLI SHALL print a message stating that no analyzable files were found and exit with Exit_Code 2.

### Requirement 5: Remote scan loading

**User Story:** As a developer, I want to scan a public GitHub repository by name, so that I can assess a repository without cloning it.

#### Acceptance Criteria

1. WHEN the scan target matches `owner/repo` and no such local path exists, THE CLI SHALL treat the target as a Remote_Target.
2. WHEN the scan target is a `github.com` URL, THE CLI SHALL treat the target as a Remote_Target.
3. WHEN a Remote_Target is scanned, THE CLI SHALL load files through the Core GitHub helper using the global `fetch`.
4. WHERE the environment variable `GITHUB_TOKEN` is set to a non-empty value, THE CLI SHALL send it as a bearer authorization header on GitHub requests.
5. THE CLI SHALL exclude the value of `GITHUB_TOKEN` from standard output, standard error, JSON output and error messages.
6. WHILE `GITHUB_TOKEN` is unset, THE CLI SHALL send GitHub requests without an authorization header.
7. IF GitHub returns a rate-limit error while `GITHUB_TOKEN` is unset, THEN THE CLI SHALL print a message stating that the unauthenticated rate limit was reached and that setting `GITHUB_TOKEN` raises it, and exit with Exit_Code 2.
8. IF GitHub returns a rate-limit error while `GITHUB_TOKEN` is set, THEN THE CLI SHALL print a message stating that the rate limit was reached and exit with Exit_Code 2.
9. IF a remote request fails for any other reason, THEN THE CLI SHALL print the failure reason and exit with Exit_Code 2.
10. IF `fix` is run against a Remote_Target, THEN THE CLI SHALL print a message that `fix` requires a local path and exit with Exit_Code 2.

### Requirement 6: Human-readable scan output

**User Story:** As a developer, I want a concise report in the terminal, so that I can see the riskiest problems quickly.

#### Acceptance Criteria

1. WHEN a scan completes without `--json`, THE CLI SHALL print a header containing the engine name and version.
2. WHEN a scan completes without `--json`, THE CLI SHALL print a summary line with the counts of files analyzed, files skipped, functions, call edges, circular dependencies, and Findings per Severity.
3. WHEN a scan completes without `--json`, THE CLI SHALL print a findings table sorted by Severity from `CRITICAL` to `INFO`, then by file path, then by start line.
4. THE CLI SHALL print for each Finding in the table its finding id, Severity colored by level, category, function name, `file:line`, and a one-line reason.
5. WHERE a Finding has a Remediation_Plan, THE CLI SHALL mark that row with a "fix available" marker.
6. WHEN a scan completes without `--json`, THE CLI SHALL print a "Top 5 riskiest functions" list ranked by blast-radius score for an `UNCAUGHT_EXCEPTION` fault, highest first.
7. IF fewer than 5 functions exist, THEN THE CLI SHALL list all functions in the same ranking.
8. IF a scan yields zero Findings, THEN THE CLI SHALL print a line stating that no findings were detected.

### Requirement 7: JSON scan output

**User Story:** As a CI engineer, I want stable machine-readable output, so that I can post-process results with other tools.

#### Acceptance Criteria

1. WHERE `--json` is passed, THE CLI SHALL write a single JSON document to standard output and no other text to standard output.
2. THE CLI SHALL include in the JSON document the engine name and version, the summary counts, the Skipped_Files with reasons, the Findings with a fix-available flag, and the top riskiest functions.
3. THE CLI SHALL emit the JSON document with a fixed key set and a fixed key order for any given input.
4. THE CLI SHALL include a `schemaVersion` integer field in the JSON document.
5. THE CLI SHALL order Findings in the JSON document by the same ordering as the human table.
6. WHEN the same source is scanned twice, THE CLI SHALL produce byte-identical JSON output apart from the fields that record duration.

### Requirement 8: Severity gating

**User Story:** As a CI engineer, I want the scan to fail the build above a chosen severity, so that risky changes are blocked.

#### Acceptance Criteria

1. WHERE `--fail-on <threshold>` is passed, THE CLI SHALL exit with Exit_Code 1 if and only if at least one Finding has a Severity at or above the Threshold.
2. THE CLI SHALL rank Severity as `CRITICAL` above `HIGH` above `MEDIUM` above `LOW` above `INFO`.
3. WHERE `--fail-on` is not passed, THE CLI SHALL exit with Exit_Code 0 after a successful scan regardless of Findings.
4. WHEN `--fail-on` causes Exit_Code 1, THE CLI SHALL print the count of Findings at or above the Threshold.
5. IF a usage or load error occurs, THEN THE CLI SHALL exit with Exit_Code 2 and not with Exit_Code 1.

### Requirement 9: Finding identifiers

**User Story:** As a developer, I want finding ids I can pass between commands, so that I can act on a specific finding.

#### Acceptance Criteria

1. THE CLI SHALL use the Core's `findingId` as the finding id in scan output, with no CLI-side re-derivation.
2. WHEN the same source text is scanned twice, THE Engine SHALL produce the same `findingId` for each Finding. The design SHALL verify this property against the Core and SHALL flag any non-determinism as a defect before the CLI relies on it.
3. WHEN `morpheus bugfix <finding-id>` is run, THE CLI SHALL scan the target and select the Finding whose `findingId` equals the argument.
4. IF no Finding has the given id, THEN THE CLI SHALL print a message naming the id and exit with Exit_Code 2.

### Requirement 10: Fix command, dry run

**User Story:** As a developer, I want to preview automatic fixes, so that I can review changes before they touch my files.

#### Acceptance Criteria

1. WHEN the user runs `morpheus fix [path]` without `--write`, THE CLI SHALL print a unified diff for every Finding that has a Remediation_Plan.
2. WHILE `--write` is not passed, THE CLI SHALL leave the content and modification time of every file on disk unchanged.
3. WHEN no Finding has a Remediation_Plan, THE CLI SHALL print a message stating that no deterministic fixes are available and exit with Exit_Code 0.
4. THE CLI SHALL produce each diff from the Core's mutation-diff function applied to the mutation's Rollback_Record.
5. WHEN a dry run completes, THE CLI SHALL print the number of fixes that `--write` would apply.

### Requirement 11: Fix command, write with rollback

**User Story:** As a developer, I want fixes applied atomically across files, so that a failure never leaves my repository half-modified.

#### Acceptance Criteria

1. WHERE `--write` is passed, THE CLI SHALL apply each Remediation_Plan's splices through the Engine's mutator, which produces a Rollback_Record per file.
2. WHEN a file is written, THE CLI SHALL print its Fingerprint before and after the mutation.
3. WHERE `--write` is passed, THE CLI SHALL apply no more than one splice batch to the same line range in one operation.
4. IF applying or writing any file fails, THEN THE CLI SHALL roll back every file already written using its Rollback_Record, report each file restored, and exit with Exit_Code 2.
5. WHEN a rollback completes, THE CLI SHALL leave every affected file byte-for-byte identical to its content before `fix` started.
6. IF a rollback of a file itself fails, THEN THE CLI SHALL report the file path and the failure reason and exit with Exit_Code 2.
7. IF the source of a file has changed on disk between the scan and the write, THEN THE CLI SHALL skip that file, report it, and continue with remaining files.

### Requirement 12: Bugfix command

**User Story:** As a developer, I want a Kiro-style bugfix spec for one finding, so that I can hand the fix off to a spec workflow.

#### Acceptance Criteria

1. WHEN the user runs `morpheus bugfix <finding-id> [path]`, THE CLI SHALL scan the target and generate a bugfix spec for the matching Finding using the Engine's bugfix generation and markdown rendering functions.
2. WHEN `-o <file>` is passed, THE CLI SHALL write the markdown to that file.
3. WHEN `-o` is not passed, THE CLI SHALL write the markdown to `bugfix.md` in the current directory.
4. WHEN the spec file is written, THE CLI SHALL print the path written.
5. IF the output file cannot be written, THEN THE CLI SHALL print the path and failure reason and exit with Exit_Code 2.

### Requirement 13: Build, scripts and documentation

**User Story:** As a maintainer, I want scripts, CI documentation and README coverage for the CLI, so that others can build and adopt it.

#### Acceptance Criteria

1. THE CLI SHALL compile with `tsc` into `packages/morpheus-cli/dist`, with entry point `dist/index.js` carrying a `#!/usr/bin/env node` first line.
2. THE root `package.json` SHALL define a `build:cli` script that compiles the CLI.
3. THE root `package.json` SHALL define a `morpheus` script that runs `node packages/morpheus-cli/dist/index.js` with forwarded arguments.
4. THE repository SHALL contain `docs/ci-example.yml` that runs `morpheus scan . --fail-on high`, and SHALL NOT place it under `.github/workflows`.
5. THE README SHALL contain a section titled "Headless: the morpheus CLI" with three example commands and sample output.
6. THE README SHALL describe the CLI as "the skeleton also runs headless" and SHALL NOT describe it as a third Skeleton Crew app.

### Requirement 14: Test coverage and verification

**User Story:** As a maintainer, I want automated tests for the CLI's contracts, so that regressions are caught in CI.

#### Acceptance Criteria

1. THE CLI package SHALL use `vitest` as its test runner, declared as a `devDependency` of `packages/morpheus-cli` if not already present.
2. THE root `test` script SHALL run the CLI package's tests together with the existing tests.
3. THE CLI test suite SHALL include unit tests for argument parsing covering valid, missing and unknown arguments.
4. THE CLI test suite SHALL include a property-based test showing that Exit_Code is 1 if and only if some Finding has Severity at or above the Threshold.
5. THE CLI test suite SHALL include a test showing that the JSON output has a stable shape and key order.
6. THE CLI test suite SHALL include a test showing that a `fix` dry run leaves every file in a temporary directory unchanged.
7. THE CLI test suite SHALL include a test where a failure is injected during `fix --write` and every file in a temporary directory is restored byte-for-byte.
8. THE CLI test suite SHALL include an end-to-end test that writes the Core's sample repository to a temporary directory and scans it.
9. THE CLI test suite SHALL include a test showing that `GITHUB_TOKEN` does not appear in any output stream or error message.
10. WHEN the work is complete, THE repository SHALL pass `pnpm run lint:boundaries`, the TypeScript type check, and all tests with zero failures.
