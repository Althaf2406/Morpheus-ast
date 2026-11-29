# Implementation Plan: split-large-files

## Overview

Pure mechanical refactor in TypeScript. Sixteen Source_Files over 150 lines are split by responsibility, following the staged order in the design (smallest blast radius first, `contracts.ts` and the two adapters last). After every split, the typecheck and tests of the affected package run and must pass before the next split starts (Requirement 7.1, 7.2). The length checker is created first but is only wired into `lint` and the Roundtrip_Guard_Hook after the last split, so the hook does not fail on files that are still queued. A final full verification and a before/after line count report close the plan.

Rules that apply to every split task:
- Move code verbatim. No renames, no control-flow or constant changes (Requirements 1.5, 4.1).
- Re-measure every new file with `wc -l`. Split again if any exceeds 150 lines (Requirement 1.3).
- Do not use `any`. Do not add domain vocabulary to `packages/morpheus-ast-core/` (Requirements 4.7, 5.3).
- Edit existing tests only for import paths (Requirement 4.6).
- Run `pnpm run lint:boundaries` after each split in addition to typecheck and tests.

Verification commands per package:
- Core: `pnpm --filter morpheus-ast-core run typecheck && pnpm --filter morpheus-ast-core test`
- Necro app: `pnpm --filter necro-compiler-game run typecheck && pnpm --filter necro-compiler-game test`
- InfraShield app: `pnpm --filter infrashield-chaos run typecheck && pnpm --filter infrashield-chaos test`

## Tasks

- [x] 1. Add the length checker script
  - [x] 1.1 Create `scripts/check-file-length.mjs`
    - Implement as specified in the design: `LENGTH_LIMIT = 150`, `LENGTH_ROOT` env override, scan `packages/`, `apps/`, `site/`, skip `node_modules`, `dist`, `__tests__`, `tests`, `.git`, `.turbo`, match `.ts`/`.tsx`, exclude `*.test.*`
    - Print every offending `path: N lines` to stderr and exit 1; print an OK line and exit 0 otherwise
    - No allowlist, exemption list, or ignore-comment convention
    - Do not wire it into `package.json` or the hook yet (see task 19)
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_

  - [x] 1.2 Write property test for checker scan scope
    - **Property 2: Length_Checker scan scope is exactly the defined Source_File set**
    - Generate fixture trees under a temp dir, set `LENGTH_ROOT`, and assert a violation is reported if and only if the file is in scope and over 150 lines
    - Include example cases: clean tree exits 0; a 151-line file exits 1 and prints its path. Mirror `packages/morpheus-cli/tests/boundaries.test.ts`
    - **Validates: Requirements 6.2, 6.3, 6.4, 6.5, 6.6**

  - [x] 1.3 Write test that the whole repo satisfies the limit
    - **Property 1: Length limit holds everywhere after the refactor**
    - Run the checker against the real repo root and assert exit 0
    - **Validates: Requirements 1.1, 1.3, 6.4, 6.5**

- [x] 2. Split `apps/necro-compiler-game/src/mock/dungeonLayout.ts` (220 lines)
  - [x] 2.1 Split into `dungeonRooms.ts`, `dungeonCorridors.ts`, and the kept file
    - Move the `spell()` helper and the 12 `DungeonRoom` literals to `mock/dungeonRooms.ts` as `rooms`
    - Move the 11 `DungeonCorridor` literals to `mock/dungeonCorridors.ts` as `corridors`
    - Keep `mockDungeonLayout` exported from `mock/dungeonLayout.ts`, built from the two arrays
    - _Requirements: 1.2, 1.5, 8.1, 8.2_

  - [x] 2.2 Verify necro app: typecheck, tests, boundaries
    - Run the Necro app commands above, then `pnpm run lint:boundaries`
    - Fix the split before continuing if anything fails
    - _Requirements: 7.1, 7.2, 5.4_

  - [x] 2.3 Write test for dungeon layout preservation
    - **Property 11: Dungeon layout split preserves exported names and output**
    - Assert `mockDungeonLayout` has the same room count (12), corridor count (11), and values as the pre-split data (compare to a literal snapshot taken from `git show HEAD:` of the original)
    - **Validates: Requirements 8.2**

- [x] 3. Split `apps/infrashield-chaos/src/layout/forceLayout.ts` (172 lines)
  - [x] 3.1 Extract `layout/forceLayoutSeed.ts`
    - Move `Field` interface, `seedShelves()`, `separatePass()`
    - Keep constants, `CityForceLayoutResult`, and `computeCityForceLayout()` in `forceLayout.ts`
    - _Requirements: 1.2, 1.5_

  - [x] 3.2 Verify InfraShield app: typecheck, tests, boundaries
    - Run the InfraShield app commands above, then `pnpm run lint:boundaries`
    - _Requirements: 7.1, 7.2, 5.4_

- [x] 4. Split `packages/morpheus-ast-core/src/topology/naming.ts` (229 lines)
  - [x] 4.1 Extract `topology/nameResolution.ts`
    - Move `clean`, `propertyNameText`, `dottedText`, `skipWrappers`, `directName`, `calleeOfArgument`, `isImmediatelyInvoked`
    - Keep `FunctionLike`, `isFunctionLike`, `legacyFunctionName`, `lineOf`, `isSynthesized`, `baseName`, `computeFunctionNames` in `naming.ts` so the six importers of `isFunctionLike` stay unchanged
    - _Requirements: 1.2, 1.5, 4.1, 4.2_

  - [x] 4.2 Verify core: typecheck, tests, boundaries
    - Run the Core commands above, then `pnpm run lint:boundaries`
    - _Requirements: 7.1, 7.2, 5.4_

- [x] 5. Split `packages/morpheus-ast-core/src/topology/exceptions.ts` (278 lines)
  - [x] 5.1 Extract `fsDetection.ts`, `riskyApis.ts`, `uncaughtResolution.ts`
    - `topology/fsDetection.ts`: `FS_MODULES`, `DEFAULT_FS_RECEIVERS`, `FS_METHODS`, `isFsModuleText`, `requiredModule`, `buildFileContext`
    - `topology/riskyApis.ts`: `RISKY_GLOBAL_CALLS`, `GLOBAL_OBJECTS`, `RISKY_OBJECT_CALLS`, `dotted`, `riskyApiName`
    - `topology/uncaughtResolution.ts`: `resolveUncaughtPaths`, `FunctionExceptionInput`, `FunctionExceptionResult`
    - Keep `PendingCall`, `ExceptionFacts`, `FileExceptionContext`, `collectExceptionFacts` in `exceptions.ts`, with forwarding re-exports of `buildFileContext`, `resolveUncaughtPaths`, and `FunctionExceptionInput` so `topology/index.ts` imports stay unchanged
    - _Requirements: 1.2, 1.5, 4.1_

  - [x] 5.2 Verify core: typecheck, tests, boundaries
    - _Requirements: 7.1, 7.2, 5.4_

- [x] 6. Split `packages/morpheus-ast-core/src/remediation/uncaughtException.ts` (241 lines)
  - [x] 6.1 Extract `remediation/identifiers.ts` and `remediation/textLayout.ts`
    - `identifiers.ts`: `collectBindingNames`, `collectDeclaredNames`, `chooseIdentifier`
    - `textLayout.ts`: `lineStartOf`, `lineEndOf`, `leadingWhitespaceOf`, `detectIndentUnit`, `collectMultiLineTokens`, `LEADING_WHITESPACE`, `MULTI_LINE_FALLBACK_UNIT`
    - Keep `planUncaughtExceptionFix` and `planInlineLayout` in the kept file. Re-export `collectDeclaredNames`, `chooseIdentifier`, `lineStartOf`, `leadingWhitespaceOf`, `detectIndentUnit` so `remediation/emptyCatch.ts` imports stay unchanged
    - _Requirements: 1.2, 1.5, 4.1_

  - [x] 6.2 Verify core: typecheck, tests, boundaries
    - _Requirements: 7.1, 7.2, 5.4_

- [x] 7. Split `packages/morpheus-ast-core/src/remediation/unusedVariable.ts` (302 lines)
  - [x] 7.1 Extract `remediation/declarationRemoval.ts` and `remediation/catchBindingRemoval.ts`
    - `declarationRemoval.ts`: the multi-declarator removal branch
    - `catchBindingRemoval.ts`: `planCatchBindingRemoval`
    - Keep `isSideEffectInitializer`, `locateDeclarator`, `planUnusedVariableFix` in the kept file. Add forwarding re-exports for any name another file or test imports from `./unusedVariable.js` (check with grep first)
    - _Requirements: 1.2, 1.5, 4.1_

  - [x] 7.2 Verify core: typecheck, tests, boundaries
    - _Requirements: 7.1, 7.2, 5.4_

- [x] 8. Split `packages/morpheus-ast-core/src/topology/index.ts` (426 lines)
  - [x] 8.1 Extract topology helper files
    - `topology/sourceRange.ts`: `getSourceRange` (shared, avoids a cycle with `index.ts`)
    - `topology/callEdges.ts`: `resolveCallee`, `extractCallEdges`, `getCalleeName`, `findNodeById` as exported functions
    - `topology/cycles.ts`: `detectCycles`
    - `topology/complexity.ts`: `computeCyclomaticComplexity`
    - `topology/unusedVariables.ts`: `detectUnusedVariables`
    - Keep `TopologyCompiler.build()` and `extractFunctions()` in `index.ts`. No new file may import `index.ts`
    - Keep the `tree.delete()` in `try/finally` exactly as before
    - _Requirements: 1.2, 1.5, 4.1, 4.2, 4.5_

  - [x] 8.2 Verify core: typecheck, tests, boundaries
    - _Requirements: 7.1, 7.2, 5.4_

  - [x] 8.3 Write test that deterministic IDs are unchanged
    - **Property 10: Deterministic IDs are unchanged by the split**
    - Compare function, module, and edge IDs from the topology compiler (and finding IDs from security ingestion once task 10 completes) against a snapshot captured from the pre-split code via `git stash`/`git show HEAD:` on a fixed corpus
    - **Validates: Requirements 4.2**

- [x] 9. Split `packages/morpheus-ast-core/src/blast-radius/fault-injector.ts` (386 lines)
  - [x] 9.1 Extract `cascade.ts`, `taint.ts`, `centrality.ts`, `graph.ts`
    - `cascade.ts`: `propagateCascade`, `determineCascadeReason`
    - `taint.ts`: `computeTaintPaths`
    - `centrality.ts`: `computeBetweennessCentrality` as an exported function. Both `FaultInjector.inject()` and the free `computeBlastRadius()` call it directly, replacing the `injector["computeBetweennessCentrality"]` bracket access
    - `graph.ts`: one exported `buildAdjacency(graph)` (merging `buildAdjacency` and `buildAdjacencyStatic`, which have identical bodies), `buildFunctionMap`, `bfsReachable`
    - Keep `FaultInjector`, `FaultInjectionError`, `computeBlastRadius` in the kept file
    - _Requirements: 1.2, 1.5, 4.1_

  - [x] 9.2 Verify core: typecheck, tests, boundaries
    - _Requirements: 7.1, 7.2, 5.4_

- [x] 10. Split `packages/morpheus-ast-core/src/security/ingestion.ts` (421 lines)
  - [x] 10.1 Extract security helper files
    - `untrustedReaders.ts`: `asBag`, `asString`, `asArray`, `asFiniteNumber`, `firstString`, `unknownLocation`, `Bag`
    - `paths.ts`: `normalizePath`, `samePath`
    - `severity.ts`: `sonarSeverity`, `snykSeverity`, `awsSeverity`, `aikidoSeverity`
    - `category.ts`: `sonarCategory`, `awsCategory`, `aikidoCategory`
    - `findingId.ts`: `IdAllocator`, `contentHash`, `make`, `findFunctionId`
    - `internalAnalysis.ts`: body of `runInternalAnalysis` and `describeReasons`
    - Keep `SecurityIngestionAdapter` in `ingestion.ts`. Confirm by grep how `runInternalAnalysis` is called and keep that call shape (method delegating to the extracted function)
    - _Requirements: 1.2, 1.5, 4.1, 4.2_

  - [x] 10.2 Verify core: typecheck, tests, boundaries
    - _Requirements: 7.1, 7.2, 5.4_

- [x] 11. Split `packages/morpheus-ast-core/src/mutator/index.ts` (220 lines)
  - [x] 11.1 Extract `mutator/spliceBatch.ts`
    - Move `splitsSurrogatePair`, `prepareBatch`, `applySorted`, `restoreSegments`, `Segment`, `newMutationId`
    - Keep `SpliceConflictError`, `MutationError`, `SurgicalMutator` in `index.ts`. Re-export `splitsSurrogatePair` and `restoreSegments` so `bedrock-advisor/index.ts`, `mutator/diff.ts`, and existing tests keep their imports
    - Preserve descending-order application, overlap detection that throws `SpliceConflictError` before mutating, and `RollbackRecord` creation unchanged
    - _Requirements: 1.2, 1.5, 4.3, 4.4_

  - [x] 11.2 Verify core: typecheck, tests (including `test:pbt`), boundaries
    - Run the Core commands plus `pnpm --filter morpheus-ast-core run test:pbt`
    - _Requirements: 7.1, 7.2, 4.3, 4.4, 5.4_

  - [x] 11.3 Write property test for splice ordering and conflict detection
    - **Property 8: Splice application preserves ordering, conflict detection, and rollback record creation**
    - Extend or confirm coverage in `mutator.pbt.test.ts`, with fast-check over generated splice batches
    - **Validates: Requirements 4.3**

  - [x] 11.4 Write property test for mutation and rollback round trip
    - **Property 9: Mutation and rollback round-trip is byte-identical**
    - Extend or confirm coverage in `mutator.pbt.test.ts`
    - **Validates: Requirements 4.4**

- [x] 12. Split `packages/morpheus-ast-core/src/mutator/diff.ts` (197 lines)
  - [x] 12.1 Extract `mutator/diffRegions.ts`
    - Move `lineIndexAt`, `regionsOf`, `changedRegions`, `groupRegions`, `Region`
    - Keep `indentKey`, `matchByIndentKey`, `regionLines`, `buildHunk`, `computeMutationDiff`, and the constants in `diff.ts`
    - _Requirements: 1.2, 1.5, 4.1_

  - [x] 12.2 Verify core: typecheck, tests, boundaries
    - _Requirements: 7.1, 7.2, 5.4_

- [x] 13. Split `packages/morpheus-ast-core/src/mutator/bugfix-generator.ts` (300 lines)
  - [x] 13.1 Extract `mutator/spliceRendering.ts` and `mutator/bugfixNarrative.ts`
    - `spliceRendering.ts`: `fenced`, `oneLine`, `isWhitespaceInsertion`, `whitespaceSummary`, `renderSplices`
    - `bugfixNarrative.ts`: `describeCurrentBehavior`, `describeExpectedBehavior`, `describeUnchangedBehavior` as free functions
    - Keep `BugfixSpecGenerator` (`generate`, `toMarkdown`) in the kept file
    - _Requirements: 1.2, 1.5, 4.1_

  - [x] 13.2 Verify core: typecheck, tests, boundaries
    - _Requirements: 7.1, 7.2, 5.4_

- [x] 14. Split `packages/morpheus-ast-core/src/bedrock-advisor/index.ts` (326 lines)
  - [x] 14.1 Extract `bedrock-advisor/promptBuilder.ts` and `bedrock-advisor/validation.ts`
    - `promptBuilder.ts`: `buildPrompt`
    - `validation.ts`: `validate`, `checkSplice`, `extractJsonObject`
    - Keep the advisor class, `complete()`, and `requireTarget()` in `index.ts`. Keep the existing `splitsSurrogatePair` import path working
    - _Requirements: 1.2, 1.5, 4.1_

  - [x] 14.2 Verify core: typecheck, tests, boundaries
    - _Requirements: 7.1, 7.2, 5.4_

- [x] 15. Checkpoint - Core splits complete
  - Run `wc -l` on every file under `packages/morpheus-ast-core/src/` except `contracts.ts` and confirm none exceeds 150 lines
  - Ensure all tests pass, ask the user if questions arise.

- [x] 16. Split `packages/morpheus-ast-core/src/contracts.ts` (689 lines) into a barrel
  - [x] 16.1 Create `contracts/` domain files and reduce `contracts.ts` to `export *` lines
    - Create `parser.ts`, `topology.ts`, `blastRadius.ts`, `mutator.ts`, `bedrockAdvisor.ts`, `bugfix.ts`, `security.ts`, `externalScanners.ts`, `diff.ts`, `loader.ts`, `github.ts`, `remediation.ts`, `engineFunctions.ts`, `engine.ts` under `packages/morpheus-ast-core/src/contracts/`
    - Move every declaration verbatim. Cross-file references use `import type` following the dependency order in the design (no cycles)
    - `contracts.ts` contains only the 14 `export * from "./contracts/<file>.js"` statements and the header comment
    - Do not edit any importer's import path. Confirm `src/index.ts` exports the same names
    - _Requirements: 1.2, 1.5, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

  - [x] 16.2 Verify core and dependents: typecheck, tests, boundaries
    - Run Core typecheck and tests, then typecheck of both apps and `morpheus-cli`, then `pnpm run lint:boundaries`
    - A missing or wrong `export *` surfaces as a `tsc` error in a consumer. Fix before continuing
    - _Requirements: 2.4, 2.5, 2.6, 7.1, 7.2, 5.4_

  - [x] 16.3 Write test that the barrel contains only re-exports and exposes the same names
    - **Property 4: Contracts barrel contains only re-export statements**
    - **Property 3: Contracts barrel re-exports are unchanged**
    - Parse `contracts.ts` with the TypeScript compiler API and assert every top-level statement is `export *` from a `./contracts/` path. Compare the exported-name set from the TypeScript checker against a list captured from `git show HEAD:` of the original file
    - **Validates: Requirements 2.1, 2.4, 2.5**

- [x] 17. Split `apps/infrashield-chaos/src/adapter.ts` (652 lines)
  - [x] 17.1 Extract `apps/infrashield-chaos/src/adapter/` helpers
    - `types.ts`: `CityNode`, `CityEdge`, `CyberCityLayout`, `SREDashboardData`, `SourceFingerprints`, `InspectorTelemetry`, `NO_FINGERPRINTS`, `LoadOutcome`, and the type-only re-exports
    - `cityLayout.ts`: `buildCityLayout`, `findingForFault`
    - `patching.ts`: `buildDeterministicPatch`, `buildBedrockRequest`, `requestAIPatch` (setter callback keeps `lastPatch` assignment in the adapter)
    - `inspection.ts`: `recordInspection`
    - `stateSnapshot.ts`: `captureState`, `restoreState`, `clearDerivedState`
    - `loadFlow.ts`: the pure orchestration part of `applyLoad`
    - Keep the class, `createInfraShieldAdapter()`, and `AdapterError` in `adapter.ts` with all `this.x =` assignments. `adapter.ts` re-exports the types as it does today
    - Only `adapter.ts` imports Core `index`. Helpers import Core only through `contracts.js`, with the extra `../` for depth
    - If `adapter.ts` is still over 150 lines, extract `adapter/queries.ts` as described in the design
    - _Requirements: 1.2, 1.3, 1.5, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

  - [x] 17.2 Verify InfraShield app: typecheck, tests, boundaries, adapter script
    - Run the InfraShield app commands, `pnpm run lint:boundaries`, and `pnpm run verify:adapters`
    - _Requirements: 3.6, 5.4, 7.1, 7.2_

- [x] 18. Split `apps/necro-compiler-game/src/adapter.ts` (623 lines)
  - [x] 18.1 Extract `apps/necro-compiler-game/src/adapter/` helpers
    - `types.ts`: `RoomSize`, `EntityType`, `DungeonRoom`, `DungeonEntity`, `DungeonCorridor`, `DungeonLayout`, `DungeonTelemetry`, `SourceFingerprints`, `NO_FINGERPRINTS`
    - `dungeonLayout.ts`: `buildDungeonLayout`, `functionToRoomSize`, `buildEntities`, `unusedVariableName`, `findingToEntityType`, `groupFindingsByFunction`
    - `spellPlanning.ts`: `planSpell`, `functionNameAt`
    - `spellCasting.ts`: `castSpellInMemory` and the in-memory/on-disk branch of `castSpell`
    - `inspection.ts`: `recordInspection`
    - `loadFlow.ts`: `activate`, `snapshot`, `restore`, `resetSession`
    - Keep `NecroCompilerAdapter`, `createNecroAdapter()`, `NecroAdapterError` in `adapter.ts`. Same import-boundary rules as task 17.1
    - Do not collide with the existing `engine/loadFlow.ts` (different folder, different file)
    - _Requirements: 1.2, 1.3, 1.5, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

  - [x] 18.2 Verify Necro app: typecheck, tests, boundaries, adapter script
    - Run the Necro app commands, `pnpm run lint:boundaries`, and `pnpm run verify:adapters`
    - _Requirements: 3.6, 5.4, 7.1, 7.2_

- [x] 19. Wire the length check into lint and the hook
  - [x] 19.1 Update root `package.json` scripts
    - Add `"lint:length": "node scripts/check-file-length.mjs"`
    - Add `"lint": "pnpm run lint:boundaries && pnpm run lint:length"`
    - Keep `lint:boundaries` and every other script unchanged
    - _Requirements: 6.7, 6.8_

  - [x] 19.2 Update `.kiro/hooks/ast-roundtrip-guard.json`
    - Change the command to `pnpm run lint:boundaries && pnpm run lint:length && pnpm --filter morpheus-ast-core run test:pbt`, keeping the matcher and other fields as they are
    - Confirm the file is still valid JSON
    - _Requirements: 6.9_

- [x] 20. Final verification and line count report
  - [x] 20.1 Run the Final_Verification_Suite once
    - `pnpm run lint:boundaries`, `pnpm run lint:length` (or `pnpm run lint`)
    - `pnpm run typecheck` for every package
    - `pnpm run test`, `pnpm --filter morpheus-ast-core run test:pbt`, and each app's `test` and `test:pbt` where defined
    - `pnpm run build:cli`, `pnpm --filter infrashield-chaos run build`, `pnpm --filter necro-compiler-game run build`
    - Also run `pnpm run verify:adapters`
    - All must pass with zero failures. Fix and re-run if any fail
    - _Requirements: 1.1, 5.4, 5.5, 7.3, 7.4_

  - [x] 20.2 Produce the before/after line count report
    - For each of the 16 files in the requirements Introduction table, report the "before" count (from the table, cross-checked with `git show HEAD:<path> | wc -l`) against the "after" count (`wc -l` on the file at the same path), plus the list of new files created and their line counts
    - Write the report to `.kiro/specs/split-large-files/line-count-report.md` and present it in the final message
    - Confirm no `any` in new files and no `apps/` import in Core (grep)
    - _Requirements: 4.7, 5.1, 5.3, 7.5_

## Notes

- All tasks are required, including test and verification sub-tasks.
- Each split is verified before the next begins. If a verification fails, fix that split first.
- `lint:length` and the hook change are applied in task 19, after the last split, so they do not fail on files that are still queued.
- Forwarding re-exports (tasks 5, 6, 7, 11) keep existing importers and tests unchanged. They are not new barrels.
- Neither `scripts/check-boundaries.mjs`, `scripts/verify-adapters.mjs`, nor `scripts/adapter-checks.cjs` should need edits, per the design. If a run shows otherwise, stop and report instead of editing silently.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "2.1"] },
    { "id": 2, "tasks": ["2.2"] },
    { "id": 3, "tasks": ["2.3", "3.1"] },
    { "id": 4, "tasks": ["3.2"] },
    { "id": 5, "tasks": ["4.1"] },
    { "id": 6, "tasks": ["4.2"] },
    { "id": 7, "tasks": ["5.1"] },
    { "id": 8, "tasks": ["5.2"] },
    { "id": 9, "tasks": ["6.1"] },
    { "id": 10, "tasks": ["6.2"] },
    { "id": 11, "tasks": ["7.1"] },
    { "id": 12, "tasks": ["7.2"] },
    { "id": 13, "tasks": ["8.1"] },
    { "id": 14, "tasks": ["8.2"] },
    { "id": 15, "tasks": ["9.1"] },
    { "id": 16, "tasks": ["9.2"] },
    { "id": 17, "tasks": ["10.1"] },
    { "id": 18, "tasks": ["10.2"] },
    { "id": 19, "tasks": ["8.3", "11.1"] },
    { "id": 20, "tasks": ["11.2"] },
    { "id": 21, "tasks": ["11.3", "11.4", "12.1"] },
    { "id": 22, "tasks": ["12.2"] },
    { "id": 23, "tasks": ["13.1"] },
    { "id": 24, "tasks": ["13.2"] },
    { "id": 25, "tasks": ["14.1"] },
    { "id": 26, "tasks": ["14.2"] },
    { "id": 27, "tasks": ["15"] },
    { "id": 28, "tasks": ["16.1"] },
    { "id": 29, "tasks": ["16.2"] },
    { "id": 30, "tasks": ["16.3", "17.1"] },
    { "id": 31, "tasks": ["17.2"] },
    { "id": 32, "tasks": ["18.1"] },
    { "id": 33, "tasks": ["18.2"] },
    { "id": 34, "tasks": ["19.1", "19.2"] },
    { "id": 35, "tasks": ["1.3", "20.1"] },
    { "id": 36, "tasks": ["20.2"] }
  ]
}
```
