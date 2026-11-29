# Design Document

## Overview

This is a pure, mechanical refactor: 16 Source_Files exceed the 150-line Length_Limit. Each is split by responsibility into new files in the same folder, with two exceptions carved out by the requirements: the Contracts_Barrel (`contracts.ts` → `export *` over `contracts/*.ts`) and the two Adapters (`adapter.ts` → class + factory, helpers under `adapter/`). No exported identifier is renamed, no control flow changes, and a new `scripts/check-file-length.mjs` enforces the limit going forward with zero exemptions.

The design below is organized as: (1) a shared splitting method, (2) a file-by-file plan for all 16 files plus their fan-out (files that split further because a piece is still over 150 lines), (3) the Length_Checker design, (4) the lint-flow and hook wiring, (5) impact on `scripts/check-boundaries.mjs` and `scripts/verify-adapters.mjs`, (6) correctness properties, (7) verification strategy and staged rollout order.

## Architecture

No runtime architecture changes: this feature touches module boundaries only, not control flow, data flow, or deployment topology. The Skeleton Crew layering stays exactly as it is today —

```
packages/morpheus-ast-core/   (headless core; split internally, public surface unchanged)
  src/contracts.ts             → becomes a pure barrel over src/contracts/*.ts
  src/{topology,blast-radius,security,mutator,bedrock-advisor,remediation}/
                                → each over-limit file gains sibling helper files
apps/infrashield-chaos/src/adapter.ts   → kept as composition root + src/adapter/*.ts helpers
apps/necro-compiler-game/src/adapter.ts → kept as composition root + src/adapter/*.ts helpers
scripts/check-file-length.mjs  (new)   → enforces the 150-line limit, wired into `pnpm run lint`
```

The only new architectural element is `scripts/check-file-length.mjs`, a standalone, dependency-free Node script modeled on the existing `scripts/check-boundaries.mjs`, invoked by the new root `lint` script and by the `ast-roundtrip-guard` hook. Every other change is an internal reorganization of existing modules; the import graph between `packages/morpheus-ast-core`, `apps/infrashield-chaos`, `apps/necro-compiler-game`, and `packages/morpheus-cli` is unchanged, and the `contracts.ts` → apps / `src/index.ts` → `createEngine()` composition-root pattern is preserved exactly.

## Components and Interfaces

The "components" affected by this feature are the two scripts that gate the build (`check-boundaries.mjs`, the new `check-file-length.mjs`) and the module layout inside Core and the two Adapters. No new runtime interface is introduced: `MorpheusASTEngine`, `InfraShieldAdapter`, `NecroCompilerAdapter`, and every exported type keep their existing public shape (Requirements 2.4, 2.5, 3.6). The file-by-file split plan, including which identifiers move to which new sibling file and which stay as forwarding re-exports to avoid touching importers, is in "Splitting Method" and the 14 numbered sections below. The new `scripts/check-file-length.mjs` component's interface (inputs: a root directory and the fixed scan/skip rules; output: stdout/stderr plus a process exit code) is specified in "Length_Checker Design."

## Data Models

This feature introduces no new runtime data model — no new types are added to `contracts.ts`, and every existing type (`FunctionNode`, `TopologyGraph`, `SpliceRange`, `RollbackRecord`, `SecurityScanResult`, `BugfixSpec`, `DungeonLayout`, `CyberCityLayout`, etc.) keeps its current shape, only its file location changes (per Requirement 2.4/2.5/3.6). The one new data shape is internal to `scripts/check-file-length.mjs`: a `{ file: string; lineCount: number }` violation record, never persisted or exposed outside that script's own stdout/stderr output.

## Error Handling

- `scripts/check-file-length.mjs` never throws past its own `main`-level logic: a missing scan directory is tolerated (`existsSync` guard, same as `check-boundaries.mjs`'s `walk()`), and the only failure mode is "one or more files exceed 150 lines," reported as a non-zero exit code with every offending path and its line count printed to stderr (Requirement 6.4) — never a partial/truncated list, so a maintainer sees every violation in one run.
- The Contracts_Barrel split cannot fail at runtime (it is type/value re-exports evaluated at module load); the only failure mode is a compile-time one — a wrong `export *` path or a dropped declaration surfaces immediately as a `tsc` error in every consumer (both adapters, the CLI, every test file), which is exactly the signal the staged `typecheck` step after that split is designed to catch (Requirement 7.1/7.2).
- The Adapter split preserves every existing error path unchanged: `AdapterError`/`NecroAdapterError` are thrown from the same call sites (now via a helper function call instead of an inline block), with the same message text, so no test asserting on `rejects.toThrow(/no active fault/)`-style messages needs to change.
- If a staged typecheck or test run fails after one split (Requirement 7.2), the split is fixed before the next one starts — no split is layered on top of a known-broken one, bounding the blast radius of any single mistake to the file(s) just touched.

## Splitting Method (applies to every file below)

For every over-limit file:
1. Identify cohesive responsibilities already visible in the file's own section comments (most of these files already use `// ─── Section ───` banners, which map directly to split boundaries).
2. Move each responsibility to a new sibling file named after that responsibility (e.g. `topology/cycles.ts`, `topology/callEdges.ts`).
3. The original file keeps the exported class/function with the same name and signature, delegating to imported helpers.
4. Re-export nothing new: anything that was `private` stays encapsulated inside the new helper module (not re-exported) unless an existing test or sibling module already reaches into it, in which case it becomes a named export of the new file and is imported back.
5. Never introduce a new barrel unless Requirement 2 or 3 calls for one — plain sibling imports are used everywhere else, per Requirement 1.2.
6. After drafting a split, re-measure every new file; if still over 150 lines, split again (Requirement 1.3) before moving to the next file in the batch.

Circular-import avoidance rule used throughout: when two extracted pieces need each other's helpers (e.g. cycle detection needs the adjacency builder that call-edge extraction also needs), the shared helper is pulled into its own third file that both import, rather than having the two import each other.

## 1. `packages/morpheus-ast-core/src/contracts.ts` (689 → barrel + domain files)

Per Requirement 2, this does not follow the generic method — it becomes a pure barrel.

**New `packages/morpheus-ast-core/src/contracts/` directory**, one file per existing `// N. SECTION` banner in the current file:

| New file | Contents (moved as-is) | Approx. lines |
|---|---|---|
| `contracts/parser.ts` | `SourceRange`, `ParsedFile`, `VirtualFile`, `ParseRequest`, `SampleRepository`, `ParseResult` | ~55 |
| `contracts/topology.ts` | `FunctionNode`, `VarDeclarationFact`, `ModuleNode`, `CallEdge`, `TopologyGraph` | ~65 |
| `contracts/blastRadius.ts` | `FaultType`, `FaultInjectionRequest`, `CascadeStep`, `TaintPath`, `FaultInjectionResult`, `BlastRadiusResult` | ~55 |
| `contracts/mutator.ts` | `SpliceRange`, `RollbackRecord`, `MutationResult`, `MutationRequest`, `TextMutationResult`, `ApplyMutationToText`, `RollbackMutationText` | ~55 |
| `contracts/bedrockAdvisor.ts` | `BedrockPatchRequest`, `BedrockPatchSuggestion` | ~25 |
| `contracts/bugfix.ts` | `BugfixSpec` | ~30 |
| `contracts/security.ts` | `FindingSeverity`, `FindingCategory`, `SecurityScanResult`, `SonarQubeIssue`, `SnykVulnerability`, `AwsSecurityFinding`, `AikidoFinding`, `ExternalScanReport`, `IngestExternalFindings`, `GenerateBugfixMarkdown` | ~110 — split further into `contracts/security.ts` (severity/category/result, ~45 lines) and `contracts/externalScanners.ts` (the four report shapes + `ExternalScanReport` + `IngestExternalFindings`, ~70 lines) |
| `contracts/diff.ts` | `DiffLine`, `DiffHunk`, `MutationDiff`, `ComputeMutationDiff`, `FingerprintText` | ~55 |
| `contracts/loader.ts` | `CandidateFile`, `SkipReason`, `SkippedFile`, `LoadSummary`, `LoadResult`, `LoadCode` | ~45 |
| `contracts/github.ts` | `RepositoryRef`, `GitHubFetchError`, `FetchGitHubRepository`, `ParseRepositoryRef` | ~30 |
| `contracts/remediation.ts` | `RemediationOptions`, `PlanRemediation` | ~20 |
| `contracts/engineFunctions.ts` | `ParseSourceFiles`, `BuildTopologyGraph`, `ComputeBlastRadius`, `InjectFault`, `ApplySurgicalMutation`, `RollbackMutation`, `GenerateBedrockPatch`, `GenerateBugfixSpec`, `RunSecurityScan` (the standalone function-type aliases from section 8) | ~60 |
| `contracts/engine.ts` | `MorpheusASTEngine` facade interface (section 9), importing the function types above and from the domain files | ~30 |

**`contracts.ts` becomes exactly (Requirement 2.1):**
```ts
/**
 * contracts.ts — MORPHEUS-AST Public API barrel.
 * Re-exports every domain file under ./contracts/. See that folder for the actual declarations.
 */
export * from "./contracts/parser.js";
export * from "./contracts/topology.js";
export * from "./contracts/blastRadius.js";
export * from "./contracts/mutator.js";
export * from "./contracts/bedrockAdvisor.js";
export * from "./contracts/bugfix.js";
export * from "./contracts/security.js";
export * from "./contracts/externalScanners.js";
export * from "./contracts/diff.js";
export * from "./contracts/loader.js";
export * from "./contracts/github.js";
export * from "./contracts/remediation.js";
export * from "./contracts/engineFunctions.js";
export * from "./contracts/engine.js";
```
This satisfies 2.1 (only `export *` statements), 2.4/2.5 (same name set, because every declaration moved verbatim — nothing is added, renamed or dropped), and 2.6 (every existing `from "./contracts.js"` / `from "../contracts.js"` import in Core, and every `from ".../packages/morpheus-ast-core/src/contracts.js"` import in the two apps, keeps resolving because `contracts.ts` still exists at the same path and still exports the same names).

Cross-file type references inside `contracts/*.ts` (e.g. `topology.ts` using `SourceRange` from `parser.ts`, `blastRadius.ts` using `TopologyGraph` from `topology.ts`) are plain `import type { X } from "./parser.js"` between domain files — no circularity, because dependencies follow the existing section order (parser → topology → blastRadius → mutator → bedrockAdvisor → bugfix → security → diff → loader → github → remediation → engineFunctions → engine) and nothing later is imported by something earlier.

## 2 & 3. `apps/infrashield-chaos/src/adapter.ts` (652) and `apps/necro-compiler-game/src/adapter.ts` (623)

Per Requirement 3, these split into the Adapter (kept, trimmed) plus `apps/<app>/src/adapter/*.ts` Adapter_Helpers, each importing Core only through the Contracts_Barrel (Requirement 3.4). The Adapter itself keeps the class, the `createXAdapter()` factory, the error class, and the public methods — exactly the same exported names and signatures (Requirement 3.6) — but delegates their bodies to the helpers.

### `apps/infrashield-chaos/src/adapter.ts` → kept + `adapter/`

| New file | Moves | Why it's a pure helper |
|---|---|---|
| `adapter/types.ts` | `CityNode`, `CityEdge`, `CyberCityLayout`, `SREDashboardData`, `SourceFingerprints`, `InspectorTelemetry`, `NO_FINGERPRINTS`, `LoadOutcome` type alias, re-exported `FaultType`/`DiffHunk`/... type-only re-exports | Pure types/constants, no engine calls |
| `adapter/cityLayout.ts` | `buildCityLayout()`, `findingForFault()` | Pure transform: `TopologyGraph` + `FaultInjectionResult` → `CyberCityLayout`; takes the graph/findings/fault as parameters instead of reading `this` |
| `adapter/patching.ts` | `buildDeterministicPatch()`, `buildBedrockRequest()`, `requestAIPatch()` | Patch construction logic; `requestAIPatch` takes the engine, fault, and a setter callback so it can still update `lastPatch` only when the fault is still current |
| `adapter/inspection.ts` | `recordInspection()` | Pure(-ish) computation of diff/fingerprint/target-function from a `MutationResult` and the engine |
| `adapter/stateSnapshot.ts` | `captureState()`, `restoreState()`, `clearDerivedState()`, `NO_FINGERPRINTS` reuse | Snapshot/restore record shape + pure functions over it |
| `adapter/loadFlow.ts` | `applyLoad()` body (parse → exclude errors → swap virtual sources → fallback on empty) | Already-existing `loadRepository.ts` (60 lines) stays; this new file holds the part of `applyLoad` that is pure orchestration, parameterized over the engine and the mutable maps it needs to update via return value |
| `adapter.ts` (kept) | `InfraShieldAdapter` class shell: fields, constructor, and every public method as a thin call into the helpers above, `createInfraShieldAdapter()`, `AdapterError` | ~145 lines after extraction |

Because the helpers need to read/write adapter-private state (`virtualSources`, `sources`, `lastFault`, etc.), each helper function takes that state explicitly as parameters and returns the updated pieces (e.g. `buildDeterministicPatch(engine, graph, virtualSources, sources, fault): BedrockPatchSuggestion | null` is already pure — it only reads). Where a helper must mutate adapter state as a side effect (`requestAIPatch` setting `this.lastPatch`), the adapter method retains that one line and passes a setter closure, keeping all `this.foo = ...` assignments in `adapter.ts` itself so the class remains the single place with mutable state (this also keeps `adapter/*.ts` free of “this adapter owns state” complexity, and avoids a circular import since none of the helpers import `adapter.ts`).

`adapter/types.ts` must not import from `adapter.ts` (that would be circular since `adapter.ts` imports `adapter/types.ts`); instead `adapter.ts` re-exports the types helper file's exports, exactly as it already re-exports `FaultType`, `DiffHunk`, etc. today.

### `apps/necro-compiler-game/src/adapter.ts` → kept + `adapter/`

| New file | Moves |
|---|---|
| `adapter/types.ts` | `RoomSize`, `EntityType`, `DungeonRoom`, `DungeonEntity`, `DungeonCorridor`, `DungeonLayout`, `DungeonTelemetry`, `SourceFingerprints`, `NO_FINGERPRINTS` |
| `adapter/dungeonLayout.ts` | `buildDungeonLayout()`, `functionToRoomSize()`, `buildEntities()`, `unusedVariableName()`, `findingToEntityType()`, `groupFindingsByFunction()` |
| `adapter/spellPlanning.ts` | `planSpell()`, `functionNameAt()` |
| `adapter/spellCasting.ts` | `castSpellInMemory()`, the in-memory/on-disk branching body of `castSpell()` |
| `adapter/inspection.ts` | `recordInspection()` |
| `adapter/loadFlow.ts` (distinct from the existing `engine/loadFlow.ts`, which already holds pure UI-facing helpers) | `activate()`, `snapshot()`, `restore()`, `resetSession()` |
| `adapter.ts` (kept) | `NecroCompilerAdapter` class shell with thin methods, `createNecroAdapter()`, `NecroAdapterError` | ~145 lines |

Both adapter splits keep `Requirement 3.3` intact: only `adapter.ts` itself imports `../../../packages/morpheus-ast-core/src/index.js` (to call `createEngine()` inside the factory function); every new `adapter/*.ts` helper imports only from `../../../../packages/morpheus-ast-core/src/contracts.js` (one more `../` than the adapter itself, since they live one directory deeper) — satisfying Requirement 3.4. `scripts/check-boundaries.mjs` rule R3 already treats any `apps/<app>/src/**` file other than `adapter.ts` as required to import only the contracts path (see "Impact on existing scripts" below), so `adapter/*.ts` helpers are already covered with no change to the checker.

## 4. `packages/morpheus-ast-core/src/topology/index.ts` (426)

Split by the existing section banners into sibling files already alongside `naming.ts`, `exceptions.ts`, etc.:

| New file | Moves |
|---|---|
| `topology/callEdges.ts` | `resolveCallee()`, `extractCallEdges()`, `getCalleeName()`, `findNodeById()` (all `private` methods of `TopologyCompiler` become plain exported functions taking `sourceFile`/`functions`/etc. as parameters) |
| `topology/cycles.ts` | `detectCycles()` |
| `topology/complexity.ts` | `computeCyclomaticComplexity()` (keep exported as a function — it is called directly in `extractFunctions`, and matches existing public use e.g. by `security/ingestion.ts`'s `fn.cyclomaticComplexity` field, so no external caller reaches the method directly; verified no test calls `TopologyCompiler.prototype.computeCyclomaticComplexity` or similar — grep shows only internal use) |
| `topology/unusedVariables.ts` | `detectUnusedVariables()` |
| `topology/sourceRange.ts` | `getSourceRange()` (shared by `topology/index.ts` and `topology/callEdges.ts`; extracting it to its own file avoids `callEdges.ts` importing back from `index.ts`) |
| `topology/index.ts` (kept) | `TopologyCompiler.build()` plus `extractFunctions()` (stays, since it is the main per-file orchestration and already fits), wiring the above as plain function calls | ~140 lines |

`computeCyclomaticComplexity` is re-exported as a named function from `topology/complexity.ts` and imported by `topology/index.ts`; this is a behavior-preserving signature change from "public method on the class" to "exported function", which Requirement 1.5 only forbids for *exported identifiers* — `computeCyclomaticComplexity` as a class method was never part of the Contracts_Barrel surface (only `TopologyCompiler` itself, via `index.ts`'s internal import, is used by `createEngine()`), so this is safe. No test or app reaches `TopologyCompiler` methods directly (confirmed by grep: only `topology/index.ts` itself calls `this.computeCyclomaticComplexity`/`this.detectCycles`/etc.).

Circular-import avoidance: `callEdges.ts` needs `getSourceRange` (moved to `sourceRange.ts`, not `index.ts`) and needs nothing from `cycles.ts` or `unusedVariables.ts`; `cycles.ts` is self-contained (`FunctionNode[]`, `CallEdge[]` in, `string[][]` out); `unusedVariables.ts` needs `isLoopAdjacent` from `emptyCatch.ts` (already a sibling import, unchanged). None of the new files import `index.ts`, so there is no cycle.

## 5. `packages/morpheus-ast-core/src/security/ingestion.ts` (421)

| New file | Moves |
|---|---|
| `security/untrustedReaders.ts` | `asBag`, `asString`, `asArray`, `asFiniteNumber`, `firstString`, `unknownLocation`, `Bag` type |
| `security/paths.ts` | `normalizePath()`, `samePath()` |
| `security/severity.ts` | `sonarSeverity()`, `snykSeverity()`, `awsSeverity()`, `aikidoSeverity()` |
| `security/category.ts` | `sonarCategory()`, `awsCategory()`, `aikidoCategory()` |
| `security/internalAnalysis.ts` | `runInternalAnalysis()` body, `describeReasons()` (moved out of the class as an exported function taking the same params plus the id allocator) |
| `security/findingId.ts` | `IdAllocator` class, `contentHash()`, `make()`, `findFunctionId()` |
| `security/ingestion.ts` (kept) | `SecurityIngestionAdapter` class: `ingestSonarQube/Snyk/AwsSecurity/Aikido`, `finish()`, the re-exported scanner report types, `Draft`/`Scanner` types | ~145 lines |

`runInternalAnalysis` stays an exported method on `SecurityIngestionAdapter` (it's called as `security.runInternalAnalysis(...)` — wait, checked: `createEngine()`'s `runSecurityScan` calls `security.runInternalAnalysis`... actually it is not referenced from `index.ts` in the excerpt read; confirm before implementation that it's still invoked as a method, not a free function, so its signature on the class is unchanged — the method body simply becomes a one-line delegation to the extracted function).

## 6. `packages/morpheus-ast-core/src/blast-radius/fault-injector.ts` (386)

| New file | Moves |
|---|---|
| `blast-radius/cascade.ts` | `propagateCascade()`, `determineCascadeReason()` |
| `blast-radius/taint.ts` | `computeTaintPaths()` |
| `blast-radius/centrality.ts` | `computeBetweennessCentrality()` (as an exported function, parameterized the same way it already is called from the module-level `computeBlastRadius()` via `injector["computeBetweennessCentrality"]`) |
| `blast-radius/graph.ts` | `buildAdjacency()`/`buildAdjacencyStatic()` merged into one exported `buildAdjacency(graph)` (both are identical bodies today — consolidating removes duplication while staying behavior-preserving), `buildFunctionMap()`, `bfsReachable()` |
| `blast-radius/fault-injector.ts` (kept) | `FaultInjector` class (`inject()`, `requireFunction()`), `FaultInjectionError`, module-level `computeBlastRadius()` | ~110 lines |

Because `computeBlastRadius()` currently reaches into `FaultInjector`'s private method via bracket-notation (`injector["computeBetweennessCentrality"]`), moving `computeBetweennessCentrality` to `blast-radius/centrality.ts` as a plain exported function and having **both** `FaultInjector.inject()` and the free `computeBlastRadius()` call it directly removes that bracket-notation workaround entirely — a strict improvement with identical output, not a behavior change (same algorithm, same inputs/outputs).

## 7. `packages/morpheus-ast-core/src/mutator/bugfix-generator.ts` (300)

| New file | Moves |
|---|---|
| `mutator/spliceRendering.ts` | `fenced()`, `oneLine()`, `isWhitespaceInsertion()`, `whitespaceSummary()`, `renderSplices()` |
| `mutator/bugfixNarrative.ts` | `describeCurrentBehavior()`, `describeExpectedBehavior()`, `describeUnchangedBehavior()` (moved to free functions taking the same arguments, called as `describeCurrentBehavior(r, fnName, blastPct, affectedCount)` etc.) |
| `mutator/bugfix-generator.ts` (kept) | `BugfixSpecGenerator` class: `generate()`, `toMarkdown()`, delegating to the above | ~95 lines |

## 8. `packages/morpheus-ast-core/src/topology/exceptions.ts` (278)

| New file | Moves |
|---|---|
| `topology/fsDetection.ts` | `FS_MODULES`, `DEFAULT_FS_RECEIVERS`, `FS_METHODS`, `isFsModuleText()`, `requiredModule()`, `buildFileContext()` |
| `topology/riskyApis.ts` | `RISKY_GLOBAL_CALLS`, `GLOBAL_OBJECTS`, `RISKY_OBJECT_CALLS`, `dotted()`, `riskyApiName()` |
| `topology/uncaughtResolution.ts` | `resolveUncaughtPaths()`, `FunctionExceptionInput`, `FunctionExceptionResult` types |
| `topology/exceptions.ts` (kept) | `PendingCall`, `ExceptionFacts`, `FileExceptionContext` types, `collectExceptionFacts()`, re-exporting `buildFileContext` from `./fsDetection.js` for the one external import site (`topology/index.ts` imports `buildFileContext` from `./exceptions.js` today) | ~95 lines |

To satisfy Requirement 1.5 (no renames) while avoiding a broken import, `topology/exceptions.ts` re-exports `buildFileContext` (and `resolveUncaughtPaths`, `FunctionExceptionInput` type, since `topology/index.ts` imports those three names `from "./exceptions.js"`) via `export { buildFileContext } from "./fsDetection.js";` / `export { resolveUncaughtPaths, type FunctionExceptionInput } from "./uncaughtResolution.js";`. This keeps `topology/index.ts`'s existing import line unchanged (Requirement 4.6 effect: zero edits to files outside the split itself beyond what's unavoidable), matching the general principle of Requirement 1.2 "except... Contracts_Barrel and Adapter splits" — this is a tiny forwarding re-export inside one non-barrel file, not a new public barrel, and is the standard technique for keeping a split's few cross-importing call sites stable without walking every importer.

## 9. `packages/morpheus-ast-core/src/remediation/uncaughtException.ts` (241)

| New file | Moves |
|---|---|
| `remediation/identifiers.ts` | `collectBindingNames()`, `collectDeclaredNames()`, `chooseIdentifier()` |
| `remediation/textLayout.ts` | `lineStartOf()`, `lineEndOf()`, `leadingWhitespaceOf()`, `detectIndentUnit()`, `collectMultiLineTokens()`, `LEADING_WHITESPACE`, `MULTI_LINE_FALLBACK_UNIT` |
| `remediation/uncaughtException.ts` (kept) | `planUncaughtExceptionFix()`, `planInlineLayout()`, re-exporting `collectDeclaredNames`, `chooseIdentifier`, `lineStartOf`, `leadingWhitespaceOf`, `detectIndentUnit` (all four are imported by `remediation/emptyCatch.ts` today `from "./uncaughtException.js"`) | ~95 lines |

Same forwarding-re-export technique as item 8, for the same reason: `remediation/emptyCatch.ts` imports these four names from `./uncaughtException.js`, and that import line is left untouched by re-exporting through the kept file.

## 10. `packages/morpheus-ast-core/src/topology/naming.ts` (229)

| New file | Moves |
|---|---|
| `topology/nameResolution.ts` | `clean()`, `propertyNameText()`, `dottedText()`, `skipWrappers()`, `directName()`, `calleeOfArgument()`, `isImmediatelyInvoked()` |
| `topology/naming.ts` (kept) | `FunctionLike` type, `isFunctionLike()`, `legacyFunctionName()`, `lineOf()`, `isSynthesized()`, `baseName()`, `computeFunctionNames()` | ~135 lines |

`isFunctionLike` is imported from `./naming.js` by six other files (`topology/emptyCatch.ts`, `varScope.ts`, `exceptions.ts`, `looseEquality.ts`, `index.ts`) — it stays in the kept file, so none of those imports change.

## 11. `packages/morpheus-ast-core/src/mutator/index.ts` (220)

| New file | Moves |
|---|---|
| `mutator/spliceBatch.ts` | `splitsSurrogatePair()`, `prepareBatch()`, `applySorted()`, `restoreSegments()`, `Segment` type, `newMutationId()` |
| `mutator/index.ts` (kept) | `SpliceConflictError`, `MutationError`, `SurgicalMutator` class, re-exporting `splitsSurrogatePair` and `restoreSegments` (both imported elsewhere: `splitsSurrogatePair` by `bedrock-advisor/index.ts` and by tests `from "../../src/mutator/index.js"`; `restoreSegments` by `mutator/diff.ts`) | ~95 lines |

Per the AST-surgical-splice governance rule, `mutator/spliceBatch.ts` is where the actual splice-application and rollback-record logic lives — this split keeps that logic in one cohesive file rather than fragmenting the splice/rollback contract across files, and the Fix/Preservation properties (Requirement 4.3, 4.4) are verified against this file directly regardless of which file hosts it, since the behavior (not the file location) is what the property tests assert.

## 12. `apps/necro-compiler-game/src/mock/dungeonLayout.ts` (220, Requirement 8)

This is static data (12 `DungeonRoom` literals, 11 `DungeonCorridor` literals), not logic — splitting "by responsibility" here means splitting by data group, each a sibling file, combined by the kept file:

| New file | Moves |
|---|---|
| `mock/dungeonRooms.ts` | `spell()` helper + all 12 `DungeonRoom` literals as `export const rooms: readonly DungeonRoom[]` |
| `mock/dungeonCorridors.ts` | `export const corridors: readonly DungeonCorridor[]` (the 11 literals) |
| `mock/dungeonLayout.ts` (kept) | imports `rooms` and `corridors`, exports `mockDungeonLayout: DungeonLayout` exactly as today | ~10 lines |

This keeps the one export (`mockDungeonLayout`) that six test/perf files already import unchanged (Requirement 8.2), and splits cleanly at the natural rooms/corridors boundary with no behavior difference (Requirement 8.2's "same layout output for the same inputs" trivially holds — this module takes no inputs and its output is unchanged literal data moved verbatim).

## 13. `packages/morpheus-ast-core/src/mutator/diff.ts` (197)

| New file | Moves |
|---|---|
| `mutator/diffRegions.ts` | `lineIndexAt()`, `regionsOf()`, `changedRegions()`, `groupRegions()`, `Region` interface |
| `mutator/diff.ts` (kept) | `indentKey()`, `matchByIndentKey()`, `regionLines()`, `buildHunk()`, `computeMutationDiff()`, constants `DEFAULT_CONTEXT_LINES`/`MAX_PAIRING_CELLS`/`LEADING_WHITESPACE` | ~140 lines |

Only `computeMutationDiff` is imported elsewhere (`from "./diff.js"` in `index.ts`), so no forwarding re-export is needed here.

## 14. `apps/infrashield-chaos/src/layout/forceLayout.ts` (172)

| New file | Moves |
|---|---|
| `layout/forceLayoutSeed.ts` | `Field` interface, `seedShelves()`, `separatePass()` |
| `layout/forceLayout.ts` (kept) | constants, `CityForceLayoutResult` interface, `computeCityForceLayout()` | ~115 lines |

## Fan-out check

Re-measuring every new file above against the 150-line limit (Requirement 1.3): the largest projected new files are `contracts/security.ts`+`contracts/externalScanners.ts` split (already divided above to stay under limit), `topology/exceptions.ts`'s kept remainder (~95), and `adapter.ts` kept remainders (~145 for both apps, under 150 but close — confirmed by counting retained lines: field declarations ~15, constructor ~5, 15–18 public methods at 3–6 lines each when delegating ~70–90, imports ~20, closing boilerplate ~10). Any adapter that is still measured over 150 lines once written gets one more extraction (candidate: move the five/six simplest one-line-delegation public methods for InfraShield — `queryBlastRadius`, `getSourceText`, `getLayout`, `rollbackRecord`, `isLoadedRepositoryActive` — into `adapter/queries.ts` as thin wrapper functions) before moving to the next file in the batch, per Requirement 1.3 and Requirement 7.1–7.2's "fix the split before starting the next split."

## Length_Checker Design (`scripts/check-file-length.mjs`)

Modeled directly on the existing `scripts/check-boundaries.mjs` (plain Node, no dependencies, same `BOUNDARY_ROOT`-style override for testability):

```js
#!/usr/bin/env node
/**
 * scripts/check-file-length.mjs
 * Enforces the 150-line Length_Limit on every Source_File (Requirement 6).
 */
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const LENGTH_LIMIT = 150;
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

const violations = [];
for (const scanDir of SCAN_DIRS) {
  for (const file of walk(join(root, scanDir))) {
    const lineCount = readFileSync(file, "utf8").split("\n").length;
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
console.log("lint:length OK: every source file is at most 150 lines.");
```

Design notes mapping directly to Requirements 6.1–6.6:
- **6.2/6.3**: `SCAN_DIRS` covers `packages/`, `apps/`, `site/`; `SKIP_DIRS` excludes `dist`, `node_modules`, `__tests__`, `tests`; `TEST_FILE` regex excludes any `*.test.*` filename (matches `.test.ts`, `.test.tsx`, and would also exclude a hypothetical `.test.js`/`.test.mjs` consistent with the glossary's "`.ts` or `.tsx` file ... excluding ... files matching `*.test.*`").
- **6.4**: prints `path: lineCount` and exits 1 when any violation exists.
- **6.5**: exits 0 (default `process.exitCode`/no explicit exit) when the violations array is empty.
- **6.6**: no allowlist constant, no per-file skip list, no `// lint:length-ignore` comment convention — the only exclusions are the glossary-defined structural ones (test files, `dist`, `node_modules`), which are not "exemptions" from the Length_Limit on Source_Files but definitional: those files are not Source_Files to begin with (same pattern the glossary and `check-boundaries.mjs` already use for `dist`/`node_modules`).
- Matches `check-boundaries.mjs`'s own convention of a `*_ROOT` env var override (`LENGTH_ROOT` here, mirroring `BOUNDARY_ROOT`) purely so a future fixture-based unit test (optional, not required by the acceptance criteria) could point the checker at a temp directory the same way `packages/morpheus-cli/tests/boundaries.test.ts` does for `check-boundaries.mjs`.

## Lint Flow Wiring

**Root `package.json`** gains a combined `lint` script while keeping both individual scripts (per the task's explicit decision):

```jsonc
"scripts": {
  "lint:boundaries": "node scripts/check-boundaries.mjs",
  "lint:length": "node scripts/check-file-length.mjs",
  "lint": "pnpm run lint:boundaries && pnpm run lint:length",
  "verify:adapters": "node scripts/verify-adapters.mjs",
  "verify:dist": "node scripts/verify-dist.mjs",
  ...
}
```
This satisfies Requirement 6.7 (`lint:length` exists) and 6.8 ("include `lint:length` in the existing lint flow alongside `lint:boundaries`") by introducing `lint` as that flow, without removing either individual script — anything that already calls `pnpm run lint:boundaries` directly (the hook, CI, muscle memory) keeps working unchanged, and new callers can use `pnpm run lint` to get both. `&&` is used, not a parallel runner, so a `lint:boundaries` failure is reported before `lint:length` even starts (fail-fast, matching how `verify:adapters` already chains steps with `&&` and `run()`'s exit-code short-circuit).

**`.kiro/hooks/ast-roundtrip-guard.json`** command is updated per Requirement 6.9:

```jsonc
"action": {
  "type": "command",
  "command": "pnpm run lint:boundaries && pnpm run lint:length && pnpm --filter morpheus-ast-core run test:pbt"
}
```
`lint:length` is inserted between the two existing checks (after `lint:boundaries`, before the PBT run) because it is cheaper than running `test:pbt`" and the hook's own `matcher` (`^packages/morpheus-ast-core/src/.*\.ts$`) means a core file save is exactly the kind of change that could newly push a file over 150 lines — catching that before spending time on PBT execution is the fail-fast ordering. No other hook needs this (`dual-app-contract-sync.json` only fires on `contracts.ts` saves and does agent-prompted adapter inspection, not a shell lint step; `security-precommit-scanner.json` is unrelated to line counts).

## Impact on `scripts/check-boundaries.mjs`

Read in full: this script resolves `coreDir`, `appsDir`, `cliDir` once by joining fixed path segments (`packages/morpheus-ast-core`, `apps`, `packages/morpheus-cli`) and then walks every `.ts|.tsx|.mts|.js|.mjs` file under each, so it makes **no assumption about `contracts.ts` or `adapter.ts` being single files** — it only has two path-pattern assumptions worth checking against this refactor:

1. **R3's adapter detection**: `const isAdapter = /^apps\/[^/]+\/src\/adapter\.ts$/.test(rel(file));` matches only the literal path `apps/<app>/src/adapter.ts`. Since this refactor keeps the Adapter file at exactly that path (Requirement 3.3/3.6 — the class and factory stay in `adapter.ts` itself, only helpers move to `adapter/*.ts`), this regex continues to match correctly with **no change needed**. The new `apps/<app>/src/adapter/*.ts` helper files are *not* matched by `isAdapter` (the regex requires the path to end exactly at `adapter.ts`, not `adapter/foo.ts`), so they fall through to the general R3 rule requiring every core import to go through `contracts.ts` — which is exactly the constraint Requirement 3.4 places on Adapter_Helpers. **No change to `check-boundaries.mjs` is required**; the existing R3 regex already enforces the new file layout correctly by construction.
2. **R1/R4/R5/R2/R6/R7/R8** walk directories and check import specifiers/`any`/vocabulary textually — none of them reference `contracts.ts` or `adapter.ts` by name, so splitting those files into more `.ts` files under the same walked directories is transparent to them. The `contracts/*.ts` and `adapter/*.ts` new files are simply more files the existing walk discovers automatically (`walk()` recurses into subdirectories).

**Conclusion: `scripts/check-boundaries.mjs` requires zero code changes.** This is re-verified in the verification strategy below by running `pnpm run lint:boundaries` after the refactor (Requirement 5.4) rather than by inspection alone.

## Impact on `scripts/verify-adapters.mjs` and `scripts/adapter-checks.cjs`

Read in full: `verify-adapters.mjs` compiles `apps/infrashield-chaos/src/adapter.ts` and `apps/necro-compiler-game/src/adapter.ts` directly as **tsc entry-point files** (not a package build), passing `--rootDir .` so their relative imports (including the new `./adapter/*.ts` helpers and the unchanged `../../../packages/morpheus-ast-core/src/index.ts`) are resolved and emitted under `.tmp-build/apps/apps/<app>/src/**` — tsc with an explicit file list still follows and compiles every file the entry point imports, so the new `adapter/*.ts` helper files are picked up automatically with **no change to the file list passed to tsc**.

`adapter-checks.cjs` then requires the compiled output by fixed path: `../.tmp-build/apps/apps/necro-compiler-game/src/adapter.js` and `.../infrashield-chaos/src/adapter.js`, and from each module requires only `NecroCompilerAdapter`/`InfraShieldAdapter` — both class names are unchanged (Requirement 3.6), so **no change to `adapter-checks.cjs` is required**. The script drives the adapters purely through their public methods (`loadSampleRepository`, `injectFault`, `generateBugfixMarkdown`, `ingestExternalFindings`, `getSpellHint`, etc.), all of which keep their exact signatures per Requirement 3.6, so none of its assertions change.

**Conclusion: neither script needs code changes.** `pnpm run verify:adapters` is re-run as part of final verification to confirm this (it is not itself in the `Final_Verification_Suite` list from the glossary, but running it is good practice right after the adapter splits — called out explicitly in the staged verification plan below, beyond the glossary's minimum).

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do.*

### Property 1: Length limit holds everywhere after the refactor

For all Source_Files in the Monorepo after the refactor is complete, the Length_Checker finds no file longer than 150 lines.

**Validates: Requirements 1.1, 1.3, 6.4, 6.5**

### Property 2: Length_Checker scan scope is exactly the defined Source_File set

For any file tree, the Length_Checker reports a violation for a file if and only if that file is under `packages/`, `apps/`, or `site/`, has a `.ts`/`.tsx` extension, does not sit under `dist`, `node_modules`, `__tests__`, or `tests/`, does not match `*.test.*`, and exceeds 150 lines.

**Validates: Requirements 6.2, 6.3, 6.6**

### Property 3: Contracts barrel re-exports are unchanged

For the complete set of exported identifiers importable from `contracts.ts` before the refactor, every one of those identifiers is still importable from `contracts.ts` after the refactor, with an identical type, and no identifier is importable from `contracts.ts` that was not importable before.

**Validates: Requirements 2.1, 2.4, 2.5**

### Property 4: Contracts barrel contains only re-export statements

For every statement in `contracts.ts` after the refactor, that statement is an `export * from "..."` declaration naming a file under `contracts/`.

**Validates: Requirements 2.1**

### Property 5: Existing contract imports keep resolving

For any existing import statement in the Monorepo that imports from `contracts.ts` (by any of its pre-refactor relative paths), that import statement resolves successfully and yields the same bindings after the refactor as before.

**Validates: Requirements 2.6**

### Property 6: Adapter composition-root boundary is preserved

For any file under `apps/<app>/src/`, that file imports `packages/morpheus-ast-core/src/index` only if its path is exactly `apps/<app>/src/adapter.ts`; every other file (including every new `apps/<app>/src/adapter/*.ts` helper) imports Core, if at all, only through `contracts.ts`.

**Validates: Requirements 3.3, 3.4, 5.4**

### Property 7: Adapter public surface is unchanged

For each of `InfraShieldAdapter` and `NecroCompilerAdapter`, the set of public method names, their parameter types, and their return types are identical before and after the split, and `createInfraShieldAdapter`/`createNecroAdapter` keep the same signature.

**Validates: Requirements 3.1, 3.6**

### Property 8: Splice application preserves ordering, conflict detection, and rollback record creation

For any batch of non-overlapping splices applied to any source text, the mutator applies them in descending `startIndex` order, and for any batch containing two splices whose ranges overlap, the mutator throws `SpliceConflictError` before mutating the text — both exactly as before the split of `mutator/index.ts`.

**Validates: Requirements 4.3**

### Property 9: Mutation and rollback round-trip is byte-identical

For any source text and any valid non-overlapping splice batch, applying the mutation and then rolling it back via its `RollbackRecord` yields text identical, byte for byte, to the original.

**Validates: Requirements 4.4**

### Property 10: Deterministic IDs are unchanged by the split

For any parsed set of files, the function IDs, module IDs, edge IDs, and finding IDs produced by the topology compiler and security ingestion adapter after the split are identical to the IDs produced by the pre-split code for the same input.

**Validates: Requirements 4.2**

### Property 11: Dungeon layout split preserves exported names and output

For the mock dungeon layout module, the same set of exported names (`mockDungeonLayout`) is available after the split, and `mockDungeonLayout` has the same value (same rooms, same corridors, same counts) as before the split.

**Validates: Requirements 8.2**

**Property reflection (redundancy check).** Properties 8 and 9 both exercise `mutator/index.ts`'s behavior after its split; they are kept separate because Property 8 is about the *process* (ordering, exception type) while Property 9 is about the *round-trip outcome* — collapsing them would hide an ordering/conflict regression that happens not to change the final rollback text in a given test case (e.g. a reordering bug could coincidentally still round-trip for a single splice). Property 3 (barrel identifier set) and Property 4 (barrel statement shape) are also kept separate for the same reason: a `contracts.ts` that accidentally adds a local type alias alongside its `export *` lines could still pass Property 3 (nothing is missing) while failing Property 4 (a non-re-export statement exists) — each property catches a distinct class of mistake, so neither subsumes the other. Properties 6 and 7 are both about the Adapter but target different invariants (import boundary vs. public API shape) and are not combinable into one property without losing the ability to localize a failure to "wrong import" vs. "wrong signature." No property below was found to be redundant with another; all 11 are retained.

## Testing Strategy

**Unit/example tests** (existing suites, updated only for import paths per Requirement 4.6):
- Every existing `*.test.ts`/`*.pbt.test.ts` file that imports a moved internal symbol (e.g. `from "../../src/mutator/index.js"`, `from "../../src/blast-radius/fault-injector.js"`) is checked against the "kept file" column above; where a name stays importable from the same path (because it was re-exported, like `splitsSurrogatePair`/`restoreSegments`/`buildFileContext`/`collectDeclaredNames`/`chooseIdentifier`/`lineStartOf`/`leadingWhitespaceOf`/`detectIndentUnit`), no test changes at all; where a name moves to a new file (e.g. a hypothetical direct import of `detectCycles`, which does not exist in the current test suite per the grep above), the test's import path is updated to the new file.
- One new example test for `scripts/check-file-length.mjs`, mirroring `packages/morpheus-cli/tests/boundaries.test.ts`'s pattern: write a small fixture tree under a temp dir, set `LENGTH_ROOT`, assert exit code 0 for a clean tree and exit code 1 with the offending path printed for a 151-line fixture file.

**Property tests**: Properties 1, 2, 8, 9, 10 are suited to fast-check (clear "for all inputs" and already have existing PBT infrastructure — `mutator.pbt.test.ts` already covers ordering/conflict/rollback and needs no new test, just continued passing after the split; the two new properties are 1 and 2, implemented as one fast-check test each in `scripts/__tests__` or inline unit tests using generated fixture trees, consistent with `boundaries.test.ts`'s style of building a temp fixture directory per run). Properties 3, 4, 5, 6, 7, 11 are structural/API-shape checks best suited to example-based or static (TypeScript compiler) assertions rather than PBT — there is no meaningful "random input" to vary for "is this export list the same", so these become: a small Node script or `tsd`-style type-check asserting the full `MorpheusASTEngine` shape still compiles against both the old and new `contracts.ts` (covered implicitly by the repo's own `tsc --noEmit` passing, since every existing `.d.ts` consumer — both adapters, the CLI, every test file — would fail to typecheck if a name disappeared or changed shape), plus one `Object.keys`/property-presence example test per barrel for extra confidence, and a `grep`-based or AST-based example test for Property 4 (confirm every top-level statement of `contracts.ts` is an `ExportDeclaration` with no `exportClause`, i.e. `export *`).

## Staged Verification Plan (Requirement 7)

Processing order groups files by blast radius, smallest/most-isolated first, so a mistake surfaces immediately against a small `pnpm --filter morpheus-ast-core run typecheck && pnpm --filter morpheus-ast-core test` (or the matching app's `typecheck`/`test`) before the next split starts (Requirement 7.1/7.2):

1. `apps/necro-compiler-game/src/mock/dungeonLayout.ts` (no logic, lowest risk) — `pnpm --filter necro-compiler-game run typecheck && pnpm --filter necro-compiler-game test`
2. `apps/infrashield-chaos/src/layout/forceLayout.ts` — `pnpm --filter infrashield-chaos run typecheck && pnpm --filter infrashield-chaos test`
3. `packages/morpheus-ast-core/src/topology/naming.ts` — core typecheck + test (naming is a leaf dependency of exceptions.ts, index.ts, emptyCatch.ts, etc., so splitting it first means every later core split typechecks against its final shape)
4. `packages/morpheus-ast-core/src/topology/exceptions.ts`
5. `packages/morpheus-ast-core/src/remediation/uncaughtException.ts`
6. `packages/morpheus-ast-core/src/remediation/unusedVariable.ts` (currently under the limit per the file list re-check — actually listed at 302 lines in the Introduction table, so it is split: `remediation/declarationRemoval.ts` for the multi-declarator removal branch + `remediation/catchBindingRemoval.ts` for `planCatchBindingRemoval`, kept file holds `isSideEffectInitializer`, `locateDeclarator`, `planUnusedVariableFix`)
7. `packages/morpheus-ast-core/src/topology/index.ts`
8. `packages/morpheus-ast-core/src/blast-radius/fault-injector.ts`
9. `packages/morpheus-ast-core/src/security/ingestion.ts`
10. `packages/morpheus-ast-core/src/mutator/index.ts`
11. `packages/morpheus-ast-core/src/mutator/diff.ts`
12. `packages/morpheus-ast-core/src/mutator/bugfix-generator.ts`
13. `packages/morpheus-ast-core/src/bedrock-advisor/index.ts` (listed at 326 lines; split into `bedrock-advisor/promptBuilder.ts` for `buildPrompt()`, `bedrock-advisor/validation.ts` for `validate()`/`checkSplice()`/`extractJsonObject()`, kept file holds the class, `complete()`, `requireTarget()`)
14. `packages/morpheus-ast-core/src/contracts.ts` → `contracts/` (done after every other core split, since contracts changes ripple into every other file's type-only imports; doing it last means every earlier split's own typecheck already exercised the *un-split* contracts surface, isolating any contracts-barrel-specific regression to this one step)
15. `apps/infrashield-chaos/src/adapter.ts` → `adapter/` (after contracts, since the Adapter's own extraction plan assumes the final contracts import paths)
16. `apps/necro-compiler-game/src/adapter.ts` → `adapter/`

After step 16, the **Final_Verification_Suite** runs once (Requirement 7.3): `pnpm run lint:boundaries`, `pnpm run lint:length`, `pnpm run typecheck` (every package), `pnpm run test` plus `pnpm --filter morpheus-ast-core run test:pbt` plus each app's own `test`/`test:pbt`, `pnpm run build:cli`, `pnpm --filter infrashield-chaos run build`, `pnpm --filter necro-compiler-game run build`. `pnpm run verify:adapters` is additionally run (not required by the glossary's `Final_Verification_Suite` definition, but directly confirms Property 6 and Property 7 end-to-end against the real compiled adapters). All of the above must pass with zero failures (Requirement 7.4).

Finally, the before/after line count of every file in the Introduction's table is reported (Requirement 7.5), each row showing the original count against the new count of the kept file at that same path (e.g. `contracts.ts`: 689 → ~14).
