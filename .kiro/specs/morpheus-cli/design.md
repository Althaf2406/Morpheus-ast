# Design Document

## Overview

`morpheus-cli` is a new workspace package at `packages/morpheus-cli` (package name `morpheus-cli`, bin `morpheus`). It is a thin, dependency-free terminal client over the headless Core engine: it parses arguments, turns a target (local path or GitHub reference) into `VirtualFile[]` via `loadCode` / `fetchGitHubRepository`, calls `createEngine()` for parsing, topology, security scanning, remediation and bugfix generation, and renders the result as text or JSON. It never adds analysis logic of its own — every number and id it prints comes from the Core.

It is not a third Skeleton Crew app (per `.kiro/steering/00-skeleton-isolation.md`, that steering's "two applications" language refers to `apps/infrashield-chaos` and `apps/necro-compiler-game`). The CLI follows the same import-boundary spirit by depth: it may import only `packages/morpheus-ast-core/src/contracts.js` and the package's public entry (`morpheus-ast-core`, which resolves to `src/index.js` / `dist/index.js`) to call `createEngine()`. No other internal Core path is imported, matching the existing `apps/*/src/adapter.ts` composition-root pattern used by rule R3 of `scripts/check-boundaries.mjs`. `scripts/check-boundaries.mjs` is not modified by this feature — `packages/morpheus-cli` is outside `coreDir` and `appsDir`, so its existing R1–R5 walks are unaffected; no new rule is required for the CLI to stay within the single-entry-point discipline, since that discipline is enforced here by code review and the module layout below, not by the script.

## Steering compliance notes

- **`00-skeleton-isolation.md`**: the CLI is a third workspace package, sitting beside `packages/morpheus-ast-core` and the two `apps/*`. It imports Core only through `contracts.ts` and the public entry, mirroring the `adapter.ts` composition-root rule. `strict: true`, zero `any`, zero UI dependencies.
- **`ast-surgical-splice.md`**: the CLI never constructs or edits splices itself. `fix` takes the `MutationRequest` objects `planRemediation` (Core) returns and passes them unchanged to `applyMutationToText` / the file-writing wrapper around `SurgicalMutator`. All descending-order application, overlap detection (`SpliceConflictError`) and `RollbackRecord` creation happen inside the Core; the CLI only orchestrates *which files* get which already-built `MutationRequest`, catches the Core's errors, and drives rollback by calling the Core's `rollbackMutationText` / rewriting the file with the restored text. The CLI's own source is edited by ordinary file-write tools, not by the splice mechanism — that mechanism governs user source code mutation, not CLI development.
- **150-line limit**: every module below is scoped to one responsibility so each file (including tests) stays under 150 lines; wide areas (argument parsing, rendering, remote loading, fix orchestration) are each split into multiple small files rather than one large one.

## Architecture

```
packages/morpheus-cli/
  package.json
  tsconfig.json
  src/
    index.ts              # shebang entry: parse top-level args, dispatch, set process.exitCode
    cli/
      parseArgs.ts         # node:util parseArgs wrapper, global + per-command option specs
      help.ts              # usage text for the top-level CLI and for each command
      errors.ts            # CliUsageError (carries message + exit code 2) and formatting
    style/
      color.ts             # ansi() + shouldColor(env, flags) — Requirement 3
      severityColor.ts      # severity -> color mapping
    target/
      classify.ts          # classifyTarget(value, pathExists) -> Local | Remote — Requirement 5.1-5.2
      githubRef.ts          # thin wrapper calling contracts' parseRepositoryRef passthrough re-export
    loading/
      localLoader.ts        # walk a directory -> CandidateFile[] -> engine.loadCode()
      remoteLoader.ts       # build fetch with optional bearer header, call engine.fetchGitHubRepository
      tokenRedaction.ts     # redact(value, secrets) applied to every output stream — Requirement 5.5
    scan/
      runScan.ts            # orchestrates load -> parse -> topology (via runSecurityScan) -> findings
      ordering.ts            # one comparator: severity desc, path asc, line asc — shared by human + JSON
      topFunctions.ts        # top-N by blast-radius score for UNCAUGHT_EXCEPTION
      humanReport.ts          # renders header, summary, table, top functions, zero-findings line
      jsonReport.ts           # renders the fixed-shape JSON document
      gating.ts               # Threshold parsing/ranking + exit-code decision — Requirement 8
    fix/
      planAll.ts             # finding[] -> Map<filePath, MutationRequest> via engine.planRemediation
      dryRun.ts               # renders diffs via engine.computeMutationDiff, no I/O
      writeFix.ts             # applies, fingerprints, rolls back on failure, detects stale source
    bugfix/
      runBugfix.ts            # select finding by id, call engine.generateBugfixSpec + ...Markdown, write file
    commands/
      scan.ts
      fix.ts
      bugfix.ts
  tests/
    ... one *.test.ts per module above, plus pbt/ for property tests
  dist/                      # build output, dist/index.js starts with #!/usr/bin/env node
```

Each `commands/*.ts` file is a short coordinator: parse that command's options, call the matching module(s) above, map the result to an exit code. `index.ts` only resolves `--version`/top-level `--help`/the command name and delegates.

### Dependency direction

```
commands/*  →  scan/*, fix/*, bugfix/*, cli/*, style/*
scan/*, fix/*, bugfix/*, loading/*, target/*  →  "morpheus-ast-core" (createEngine) + "morpheus-ast-core/contracts" types only
```

No module under `src/` imports a Core path other than the two allowed ones. `createEngine()` is called exactly once, in `index.ts`, and the resulting `MorpheusASTEngine` is threaded through as a plain argument — no module-level singleton, no hidden import of Core internals.

## Components and Interfaces

### 1. Argument parsing (`cli/parseArgs.ts`, `cli/help.ts`, `cli/errors.ts`)

```typescript
export interface GlobalOptions {
  readonly json: boolean;
  readonly noColor: boolean;
  readonly help: boolean;
  readonly version: boolean;
}

export interface ScanOptions extends GlobalOptions {
  readonly target: string;           // defaults to "."
  readonly failOn: Threshold | null; // Requirement 8
  readonly maxFiles: number;         // defaults to loader's default (60), validated 1-500
}

export interface FixOptions extends GlobalOptions {
  readonly target: string;
  readonly write: boolean;
}

export interface BugfixOptions extends GlobalOptions {
  readonly findingId: string;
  readonly target: string;
  readonly outputFile: string;       // defaults to "bugfix.md"
}

export class CliUsageError extends Error {
  readonly exitCode: 2;
  constructor(message: string) { super(message); this.exitCode = 2; }
}

export function parseScanArgs(argv: readonly string[]): ScanOptions;   // throws CliUsageError
export function parseFixArgs(argv: readonly string[]): FixOptions;     // throws CliUsageError
export function parseBugfixArgs(argv: readonly string[]): BugfixOptions; // throws CliUsageError
```

All three build on `node:util`'s `parseArgs` with `strict: true` (so an unknown option throws, caught and rewrapped as `CliUsageError` naming the token — Requirement 2.5) and `allowPositionals: true`. `--fail-on` and `--max-files` are validated by pure functions `parseThreshold(value): Threshold` and `parseMaxFiles(value): number`, each throwing `CliUsageError` with the accepted values/range in the message (Requirement 2.7, 2.8); these are the functions the property tests in "Correctness Properties" target directly, independent of `parseArgs` plumbing.

`--help`/`--version` are checked before requiring positionals, so `morpheus scan --help` and `morpheus --version` short-circuit before any target validation (Requirement 2.2-2.4).

### 2. Output styling (`style/color.ts`)

```typescript
export function shouldColor(env: NodeJS.ProcessEnv, flags: { noColor: boolean; json: boolean }): boolean;
export function ansi(code: string, text: string, enabled: boolean): string; // identity when !enabled
```

`shouldColor` is pure given its two inputs: `false` whenever `env.NO_COLOR` is a non-empty string, or `flags.noColor`, or `flags.json`; `true` otherwise (Requirement 3.1-3.4). Every call site in `humanReport.ts` routes text through `ansi(code, text, enabled)` where `enabled = shouldColor(...)`, computed once per invocation and threaded down — no module reads `process.env` or flags itself.

### 3. Target classification (`target/classify.ts`)

```typescript
export type ScanTarget =
  | { readonly kind: "local"; readonly path: string }
  | { readonly kind: "remote"; readonly ref: string };

export function classifyTarget(
  value: string,
  pathExists: (p: string) => boolean
): ScanTarget;
```

Order of checks (Requirement 5.1-5.2): if `pathExists(value)` is true, `local`. Otherwise, if the value parses as `owner/repo` or a `github.com` URL via the Core's `parseRepositoryRef` (re-exported type-only from `contracts.ts`; the actual parsing call goes through the engine instance passed in, not a bare import of the loader module), `remote`. Otherwise `local` (and local loading will report the "does not exist" error per Requirement 4.8). `pathExists` is injected so this function is testable without the real file system.

### 4. Local loading (`loading/localLoader.ts`)

```typescript
export async function loadLocalTarget(
  root: string,
  engine: MorpheusASTEngine
): Promise<LoadResult>;
```

Walks `root` recursively with `node:fs/promises`, skipping directory names the Loader already treats as ignored (`node_modules`, `dist`, `build`, `.git` — read from the same constants Core uses conceptually; the CLI does not duplicate the list, it simply does not prune further and lets every file flow into `engine.loadCode(candidates)`, which applies the real filters). This keeps the single source of truth for eligibility in the Core (Requirement 4.3) while the directory walk itself is CLI-only I/O concern. Read errors on the root itself (`ENOENT`, `EACCES`) are caught and rethrown as `CliUsageError` naming the path (Requirement 4.8).

`--max-files n` is honored by re-slicing: the Core's `loadCode` always applies its own fixed default (`MAX_FILES = 60`) and cannot be parameterized, so when `n !== 60` the CLI takes the full candidate set, lets `loadCode` run once to get filtering (skip reasons for type/folder/test/size/duplicates), then re-applies the file-count/byte cap at `n` itself using the same ordering `loadCode` uses (sorted eligible files, cumulative byte budget unless `n` changes it) and relabels the newly-excluded tail as `"limit exceeded"` (Requirement 4.5-4.7). This re-slicing logic lives in `loading/localLoader.ts` as a pure helper `applyFileLimit(loaded: LoadResult, maxFiles: number): LoadResult` so it can be unit-tested against small generated file sets without touching disk.

### 5. Remote loading (`loading/remoteLoader.ts`, `loading/tokenRedaction.ts`)

```typescript
export function buildAuthFetch(token: string | undefined): typeof fetch;
export async function loadRemoteTarget(
  ref: string,
  token: string | undefined,
  engine: MorpheusASTEngine
): Promise<LoadResult>; // throws CliUsageError on any GitHubFetchError
```

`buildAuthFetch` wraps the global `fetch`: when `token` is a non-empty string it adds `authorization: Bearer <token>` to every request init; otherwise it passes requests through unchanged (Requirement 5.3-5.4, 5.6). This wrapped `fetch` is the `fetchFn` argument to `engine.fetchGitHubRepository(ref, fetchFn)` — the CLI never calls the GitHub API itself or duplicates the Core's parsing/paging logic.

On `{ ok: false, error }`, `loadRemoteTarget` maps `error.kind`:
- `"rate-limit"` with no token → message stating the unauthenticated limit was reached and that `GITHUB_TOKEN` raises it (Requirement 5.7).
- `"rate-limit"` with a token → message stating the rate limit was reached (Requirement 5.8).
- `"format" | "not-found" | "network"` → `error.message` is printed as-is (Requirement 5.9).

All of these become `CliUsageError` (exit 2).

`tokenRedaction.ts` provides `redact(text: string, secret: string | undefined): string`, replacing every occurrence of `secret` with `"***"` when `secret` is non-empty. `index.ts` wraps **every** write to `stdout`/`stderr` (a single small `Writer` passed down instead of calling `console.log` directly) through `redact(text, process.env.GITHUB_TOKEN)`, so Requirement 5.5 holds regardless of which code path produced the text — usage errors, JSON output, human output, and thrown-error messages all pass through the same choke point.

### 6. Scan orchestration (`scan/*.ts`)

```typescript
export interface ScanRun {
  readonly engineName: string;
  readonly engineVersion: string;
  readonly summary: LoadSummary;
  readonly skipped: readonly SkippedFile[];
  readonly findings: readonly SecurityScanResult[];
  readonly fixAvailable: ReadonlySet<string>;      // findingId set
  readonly functionsBySeverityCounts: Readonly<Record<FindingSeverity, number>>;
  readonly topFunctions: readonly { functionId: string; name: string; filePath: string; blastRadiusScore: number }[];
  readonly totals: { files: number; functions: number; edges: number; circularDeps: number };
  readonly durationMs: number;
}

export async function runScan(
  target: ScanTarget,
  engine: MorpheusASTEngine,
  options: { maxFiles: number; githubToken: string | undefined }
): Promise<ScanRun>; // throws CliUsageError for 4.8/4.9
```

`runScan` is the single place that calls, in order: the loader (4/5), `engine.parseSourceFiles({ virtualFiles: loaded.files })`, `engine.buildTopologyGraph(parsed.files)`, `engine.runSecurityScan(parsed.files)`, and — for the "fix available" marker — `engine.planRemediation(finding, sourceTextOf(finding.filePath))` for each finding (`sourceTextOf` looks up the already-loaded `VirtualFile` text by path; no extra disk/network read). Top-5 riskiest functions (Requirement 6.6-6.7) come from `engine.injectFault({ targetFunctionId, faultType: "UNCAUGHT_EXCEPTION" }, graph)` per function, read for `blastRadiusScore`, sorted descending, sliced to `min(5, n)`.

**`engineName`/`engineVersion`**: read once from `packages/morpheus-cli`'s own `package.json` dependency-free way of identifying the Core — concretely, the CLI resolves and reads `morpheus-ast-core/package.json`'s `name`/`version` fields at runtime (a `node:fs` read of a resolved package.json, not a new dependency edge; `morpheus-ast-core` is already a workspace dependency providing the runtime import). This keeps "engine name and version" (Requirement 6.1, 7.2) sourced from the Core's own manifest rather than hand-duplicated in the CLI.

`ordering.ts` exports one function:

```typescript
export function compareFindings(a: SecurityScanResult, b: SecurityScanResult): number;
```

implementing severity (CRITICAL..INFO) descending, then `filePath` ascending, then `range.startLine` ascending (Requirement 6.3, 6.4, 7.5 — both `humanReport.ts` and `jsonReport.ts` call this same comparator, so the two renderers cannot drift apart).

`humanReport.ts` renders the header/summary/table/top-functions/zero-findings text (Requirement 6.1-6.8), using `style/color.ts` for severity coloring and the "fix available" marker from `fixAvailable`.

`jsonReport.ts` renders:

```json
{
  "schemaVersion": 1,
  "engine": { "name": "...", "version": "..." },
  "summary": { "filesAnalyzed": 0, "filesSkipped": 0, "functions": 0, "edges": 0, "circularDeps": 0, "bySeverity": { "CRITICAL": 0, "HIGH": 0, "MEDIUM": 0, "LOW": 0, "INFO": 0 } },
  "skipped": [{ "path": "...", "reason": "..." }],
  "findings": [{ "findingId": "...", "severity": "...", "category": "...", "functionId": null, "filePath": "...", "line": 0, "title": "...", "description": "...", "fixAvailable": false }],
  "topFunctions": [{ "functionId": "...", "name": "...", "filePath": "...", "blastRadiusScore": 0 }]
}
```

with this exact key set and order for every run (Requirement 7.2-7.4); no `durationMs` field is included in the document at all, so Requirement 7.6 ("byte-identical apart from duration fields") holds trivially — duration is observable only via the human header's elapsed-time line, never in the JSON. `index.ts` writes this single `JSON.stringify(doc)` call as the only thing sent to `stdout` when `--json` is set (Requirement 7.1); diagnostics, if any, go to `stderr`.

`gating.ts`:

```typescript
export type Threshold = "low" | "medium" | "high" | "critical";
export function severityRank(s: FindingSeverity): number;        // CRITICAL=4 ... INFO=0
export function thresholdRank(t: Threshold): number;              // critical=4 ... low=1
export function decideExitCode(
  findings: readonly SecurityScanResult[],
  failOn: Threshold | null
): { exitCode: 0 | 1; countAtOrAbove: number };
```

`decideExitCode` returns `exitCode: 1` iff `failOn !== null` and at least one finding has `severityRank >= thresholdRank(failOn)`; otherwise `0` (Requirement 8.1, 8.3). `countAtOrAbove` is printed by `index.ts` only when `exitCode === 1` (Requirement 8.4). Any `CliUsageError`/load failure short-circuits before `decideExitCode` is ever called, and `index.ts`'s top-level handler sets `process.exitCode = 2` directly from the caught error — `decideExitCode` is structurally incapable of producing `2`, which is what guarantees Requirement 8.5.

### 7. Fix orchestration (`fix/*.ts`)

```typescript
export interface FileFix {
  readonly filePath: string;
  readonly plan: MutationRequest;      // from engine.planRemediation, possibly empty splices
}
export function planAllFixes(
  findings: readonly SecurityScanResult[],
  sourceByPath: ReadonlyMap<string, string>,
  engine: MorpheusASTEngine
): readonly FileFix[]; // only findings with a non-null plan

export function renderDryRun(
  fixes: readonly FileFix[],
  sourceByPath: ReadonlyMap<string, string>,
  engine: MorpheusASTEngine
): { text: string; fixCount: number };

export interface WriteOutcome {
  readonly written: readonly { filePath: string; before: string; after: string }[];
  readonly skippedStale: readonly string[];
  readonly rolledBack: readonly string[];
  readonly failure: { filePath: string; message: string } | null;
}
export async function writeFixes(
  fixes: readonly FileFix[],
  sourceByPath: ReadonlyMap<string, string>,
  engine: MorpheusASTEngine,
  fs: { readFile: typeof readFile; writeFile: typeof writeFile }
): Promise<WriteOutcome>;
```

`renderDryRun` (Requirement 10.1-10.5) calls `engine.applyMutationToText(source, plan.splices)` purely in memory to get `{ mutatedSource, rollbackRecord }`, then `engine.computeMutationDiff(rollbackRecord, mutatedSource)` and renders every `DiffHunk`'s lines with `+`/`-`/context markers (and the `reindent` kind rendered as one removed + one added line, per the Core's documented hunk semantics). It performs no file I/O at all, which is what makes Requirement 10.2 ("leave content and mtime unchanged") automatically true for the dry-run path — `fs` is not even passed into this function.

`writeFixes` (Requirement 11.1-11.7) processes `fixes` in a fixed order (by `filePath`, matching the findings-table ordering's path component) and for each file:
1. Reads the current on-disk content and fingerprints it with `engine.fingerprintText`; compares against the fingerprint of `sourceByPath.get(filePath)` captured at scan time. On mismatch, records the file in `skippedStale`, reports it, and **continues to the next file** without touching it (Requirement 11.7) — this is the one case where a file is deliberately not attempted rather than rolled back.
2. Otherwise calls `engine.applyMutationToText(source, plan.splices)` — one `MutationRequest` per file, so "no more than one splice batch per line range per operation" (Requirement 11.3) holds by construction: each file gets exactly one batch, built from that file's non-overlapping remediation splices; if two findings in the same file would produce overlapping splices, the Core's `applyMutationToText` throws `SpliceConflictError`, which `writeFixes` treats as a per-file failure (goes to step 3's rollback path) rather than a crash.
3. On success, writes `mutatedSource` to disk, prints the before/after fingerprint (Requirement 11.2), and records the file (path, original content, rollback record) in an in-memory "already written" list.
4. If any step (read, apply, write) throws for any file, `writeFixes` rolls back every file in the "already written" list by calling `engine.rollbackMutationText` (or just rewriting the stored original content, which is equivalent and avoids re-deriving offsets) and writing it back to disk, reports each file restored, sets `failure`, and stops processing further files (Requirement 11.4). After all rollbacks, `index.ts` verifies — and the property test asserts — that every restored file's on-disk fingerprint equals its original fingerprint (Requirement 11.5).
5. If restoring a given file during step 4 itself throws, that file's path and the thrown message are recorded in `failure`/reported distinctly from the normal rollback report (Requirement 11.6), and the command still exits 2.

`commands/fix.ts` rejects a `remote` `ScanTarget` immediately with `CliUsageError` before any loading happens (Requirement 5.10).

### 8. Bugfix command (`bugfix/runBugfix.ts`)

```typescript
export async function runBugfix(
  findingId: string,
  target: ScanTarget,
  outputFile: string,
  engine: MorpheusASTEngine,
  writeFile: typeof writeFile
): Promise<{ path: string }>; // throws CliUsageError
```

Runs the same `runScan` as the `scan` command, finds the unique finding with `findingId === findings[i].findingId` (throwing `CliUsageError` naming the id when absent — Requirement 9.3-9.4), reconstructs the minimal `FaultInjectionResult` needed by `engine.generateBugfixSpec` by calling `engine.injectFault({ targetFunctionId: finding.functionId, faultType: "UNCAUGHT_EXCEPTION" }, graph)` when `finding.functionId` is non-null (falling back to a zero-blast-radius stand-in result when it is null, since some findings — e.g. whole-file — have no function), then `engine.generateBugfixMarkdown(engine.generateBugfixSpec(faultResult, graph))`, and writes the returned string verbatim to `outputFile` (default `bugfix.md`, or the `-o` value — Requirement 12.1-12.3). Write failures become `CliUsageError` naming the path and reason (Requirement 12.5); success prints the path (Requirement 12.4).

## Data Models

The CLI introduces no new persistent data types beyond the plain option/result interfaces above; every domain type (`SecurityScanResult`, `MutationRequest`, `RollbackRecord`, `LoadResult`, `SkippedFile`, `TopologyGraph`, `FaultInjectionResult`, `BugfixSpec`, `GitHubFetchError`, etc.) is imported from `contracts.ts` unchanged. The JSON schema in §6 is the one CLI-owned wire format, versioned by `schemaVersion`.

## Error Handling

A single `try/catch` in `index.ts` wraps command dispatch:
- `CliUsageError` → print `error.message` (through the redaction choke point) to `stderr`, `process.exitCode = 2`.
- Any other thrown error (unexpected) → print the message to `stderr`, `process.exitCode = 2`. The CLI treats this the same as a usage/load error per Requirement 8.5 ("usage or load error" is exit 2, never 1); there is no third exit code for unexpected exceptions.
- Normal completion of `scan` → `process.exitCode` set by `decideExitCode`.
- Normal completion of `fix`/`bugfix` → `process.exitCode = 0` unless the orchestration functions above reported a `failure`, in which case `2`.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Unknown command or option names the offending token and exits 2

For any argument vector containing a command name not in `{scan, fix, bugfix}`, or an option not recognized by the matched command's spec, parsing SHALL throw a `CliUsageError` whose message contains that exact token, and the resulting exit code SHALL be 2.

**Validates: Requirements 2.5**

### Property 2: Fail-on threshold validation accepts exactly the four named values

For any string, `parseThreshold` SHALL return a `Threshold` if and only if the string is exactly one of `"low"`, `"medium"`, `"high"`, `"critical"`; for every other string it SHALL throw `CliUsageError` whose message lists all four accepted values.

**Validates: Requirements 2.7**

### Property 3: Max-files validation accepts exactly the integers 1 to 500

For any string, `parseMaxFiles` SHALL return the parsed integer if and only if the string denotes an integer `n` with `1 <= n <= 500`; for every other string (non-numeric, fractional, out of range, with leading/trailing junk) it SHALL throw `CliUsageError` whose message states the accepted range.

**Validates: Requirements 2.8**

### Property 4: Color is disabled by any disabling signal and only by one

For any combination of `NO_COLOR` (set to a non-empty string or unset), `--no-color`, and `--json`, `shouldColor` SHALL return `false` if and only if at least one of the three signals is active, and `ansi(code, text, enabled)` SHALL return `text` unchanged whenever `enabled` is `false` and SHALL return a string containing `text` as a substring whenever `enabled` is `true`.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4**

### Property 5: Every Skipped_File from the Loader appears once in the Scan_Report, unmodified

For any `LoadResult`, rendering it (human or JSON) SHALL produce a list of skipped entries that is a bijection with `loadResult.skipped`: the same `path` and `reason` for each, with no entries added, removed, or altered.

**Validates: Requirements 4.4**

### Property 6: Target classification matches exactly one kind, local before remote

For any string that is a path for which the injected `pathExists` returns `true`, `classifyTarget` SHALL return `{ kind: "local" }`. For any string for which `pathExists` returns `false` and which matches the `owner/repo` shape or a `github.com` URL shape, it SHALL return `{ kind: "remote" }`. For any other string, it SHALL return `{ kind: "local" }`.

**Validates: Requirements 5.1, 5.2**

### Property 7: The GitHub auth header is present if and only if a non-empty token is supplied

For any string `token`, the request built by `buildAuthFetch(token)` SHALL include an `authorization` header equal to `"Bearer " + token` if and only if `token` is a non-empty string; for `undefined` or the empty string, no `authorization` header SHALL be present.

**Validates: Requirements 5.4, 5.6**

### Property 8: GITHUB_TOKEN never appears in any emitted text

For any non-empty token string and for any text the CLI would otherwise write to stdout, stderr, JSON output, or an error message (including messages built from a failing or rate-limited remote fetch), the text that is actually emitted, after passing through `redact`, SHALL NOT contain the token as a substring.

**Validates: Requirements 5.5**

### Property 9: The findings table and JSON findings array share one total order

For any list of `SecurityScanResult`, sorting it with `compareFindings` SHALL yield a sequence that is non-increasing in severity rank, and, within equal severity, non-decreasing in `filePath`, and, within equal severity and path, non-decreasing in `range.startLine`; the human-rendered table and the JSON `findings` array for the same input SHALL list findings in that same relative order.

**Validates: Requirements 6.3, 7.5**

### Property 10: The "fix available" marker tracks Remediation_Plan presence exactly

For any list of findings and any mock `planRemediation` returning non-null for a subset `S`, the rendered human table SHALL mark exactly the rows corresponding to `S` as "fix available", and the JSON output's `fixAvailable` flag SHALL be `true` exactly for findings in `S` and `false` for all others.

**Validates: Requirements 6.5, 7.2**

### Property 11: Top riskiest functions are the highest-scoring min(5, n)

For any list of `n` functions each with a blast-radius score, the rendered "Top 5" list SHALL contain exactly `min(5, n)` entries, SHALL be sorted by score descending, and every entry in the list SHALL have a score greater than or equal to every entry not in the list.

**Validates: Requirements 6.6, 6.7**

### Property 12: JSON output is exactly one document with a fixed key set and order

For any `ScanRun`, the text written to stdout under `--json` SHALL parse as exactly one JSON value (no trailing or leading non-JSON characters), its top-level keys SHALL equal the fixed ordered list `["schemaVersion", "engine", "summary", "skipped", "findings", "topFunctions"]`, and `schemaVersion` SHALL be an integer.

**Validates: Requirements 7.1, 7.2, 7.3, 7.4**

### Property 13: JSON output is deterministic for a fixed scan result

For any `ScanRun` value (held fixed, independent of wall-clock time), serializing it to JSON twice SHALL produce byte-identical output both times.

**Validates: Requirements 7.6**

### Property 14: Exit code is 1 if and only if some finding meets or exceeds the threshold

For any list of findings and any `Threshold`, `decideExitCode(findings, threshold).exitCode` SHALL equal `1` if and only if at least one finding has `severityRank(finding.severity) >= thresholdRank(threshold)`; for `failOn = null`, the exit code SHALL be `0` regardless of the findings list. When the exit code is `1`, `countAtOrAbove` SHALL equal the exact number of findings meeting that condition.

**Validates: Requirements 8.1, 8.2, 8.3, 8.4**

### Property 15: A usage or load error never produces exit code 1

For any of the CLI's defined usage/load error conditions (unknown token, invalid `--fail-on`/`--max-files`, missing/unreadable local path, no eligible files, remote fetch failure), the resulting exit code SHALL be `2`, and SHALL NOT be `1`, regardless of what findings a hypothetical successful scan of the same input might have produced.

**Validates: Requirements 8.5**

### Property 16: The finding id shown in output is always the Core's id, unmodified

For any `SecurityScanResult`, the id rendered in the human table and the `findingId` field in JSON SHALL be reference-equal (same string value) to `finding.findingId`, with no CLI-side transformation, truncation or re-hashing.

**Validates: Requirements 9.1**

### Property 17: Bugfix selection finds the unique matching finding or fails naming the id

For any list of findings with distinct `findingId`s and any id value, selecting by that id SHALL return the finding whose `findingId` equals it when one exists, and SHALL otherwise throw `CliUsageError` whose message contains exactly that id.

**Validates: Requirements 9.3, 9.4**

### Property 18: Dry-run diffs correspond exactly to findings with a Remediation_Plan

For any list of findings and any mock `planRemediation`, `renderDryRun` SHALL print exactly one diff per finding for which the plan is non-null and print nothing for the rest; when every plan is `null`, it SHALL instead report that no deterministic fixes are available; `fixCount` SHALL equal the number of non-null plans.

**Validates: Requirements 10.1, 10.3, 10.5**

### Property 19: Dry run never touches the file system

For any set of files in a temporary directory and any non-empty set of Remediation_Plans for them, running the dry-run path SHALL leave every file's content and modification time byte-for-byte and millisecond-for-millisecond unchanged.

**Validates: Requirements 10.2**

### Property 20: Fingerprint-before and fingerprint-after are printed and differ exactly when the mutation changed the text

For any file written during `fix --write`, the CLI SHALL print `fingerprintText` of the content before and after the mutation, and these two values SHALL be equal if and only if the mutation's splice set was empty (produced no change) and SHALL differ otherwise.

**Validates: Requirements 11.2**

### Property 21: A failure at any point during `--write` restores every previously written file byte-for-byte

For any ordered set of files to fix and any index `i` at which a failure is injected (on read, apply, or write), after rollback every file written before index `i` SHALL have on-disk content with a fingerprint equal to its original fingerprint, each such file SHALL appear in the reported "restored" list, and the exit code SHALL be `2`.

**Validates: Requirements 11.4, 11.5, 11.6**

### Property 22: A file whose source changed since the scan is skipped, not mutated, and does not block other files

For any set of files to fix in which an arbitrary non-empty subset has been modified on disk after the scan's fingerprint was captured, `writeFixes` SHALL skip exactly that subset (leaving their content unchanged and reporting them), and SHALL still successfully process every file outside that subset.

**Validates: Requirements 11.7**

### Property 23: The written bugfix markdown is exactly the Core's rendering

For any `FaultInjectionResult`/`TopologyGraph` pair, the text written to the output file SHALL equal `engine.generateBugfixMarkdown(engine.generateBugfixSpec(faultResult, graph))` character for character, with no CLI-side modification.

**Validates: Requirements 12.1**

## Testing Strategy

**Unit tests** (one file per module, example-based):
- `cli/parseArgs.ts`: one valid, one missing-positional, one unknown-option case per command (Requirement 14.3).
- `target/classify.ts`: a local path, a `owner/repo` string, a `github.com` URL, and a path-like string that happens to also look like `owner/repo`.
- `loading/localLoader.ts`: nonexistent root (Requirement 4.8), empty-after-filtering directory (Requirement 4.9), `--max-files` smaller/larger than the eligible count (Requirement 4.5-4.7).
- `loading/remoteLoader.ts`: one example per `GitHubFetchError.kind` branch (Requirements 5.7-5.9), and the `fix` + remote-target rejection (Requirement 5.10).
- `bugfix/runBugfix.ts`: `-o` path, default `bugfix.md` path, write failure (Requirements 12.2, 12.3, 12.5).
- End-to-end: write the Core's `getSampleRepository()` files to a temp directory and run `scan` against it, asserting a non-crashing run with the expected finding categories present (Requirement 14.8).

**Property tests** (`tests/pbt/`, fast-check, minimum 100 iterations each, tagged `Feature: morpheus-cli, Property N: <text>`): one test per property above. Properties 19, 21 and 22 use a temporary directory per run (via `fs.mkdtemp`) with a modest iteration count appropriate for real file I/O, per the workflow's cost guidance, while still exceeding the 2-3 examples a plain unit test would give. Properties that are pure functions of in-memory values (1-18, 20, 23) run at full iteration count with no I/O, using mocked `MorpheusASTEngine` members (`planRemediation`, `applyMutationToText`, `computeMutationDiff`, `generateBugfixSpec`/`...Markdown`, `fetchGitHubRepository`) built from the real `contracts.ts` types so the tests fail if the Core's shapes change underneath them.

**Determinism regression guard** (Requirement 9.2): rather than a new property test re-deriving what the Core's own `IdAllocator`/IDE-ordered function walk already guarantees (see "Determinism analysis" below), one example test scans the sample repository twice and asserts the two `findingId` lists are identical in both value and order.

### Determinism analysis (Requirement 9.2)

Inspected `packages/morpheus-ast-core/src/security/ingestion.ts` (`IdAllocator`, `contentHash`, `make`) and `src/topology/index.ts` (function id assignment). `findingId` is `"finding-" + contentHash([sourceScanner, category, functionId ?? filePath, discriminator].join("\u0000"))`, optionally suffixed with an ordinal for exact duplicates within one call. `contentHash` is a pure integer hash (cyrb53-style) with no clock or random input. Function ids are assigned as `fn:${filePath}:${counter}:${name}` by a single-pass, source-order AST walk per file (`fnCounter` starting at 0 per file, incremented in document order), so byte-identical source text parses to the same functions in the same order on every run, which in turn makes `runInternalAnalysis`'s iteration over `graph.functions` — and therefore every call to `IdAllocator.next` — produce the same sequence of ids on every run. **Conclusion: `findingId` is deterministic for identical source text; no defect found.** No design change or flag is needed for Requirement 9.2 beyond the regression-guard test above.
