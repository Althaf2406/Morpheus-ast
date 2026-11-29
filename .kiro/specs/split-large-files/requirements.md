# Requirements Document

## Introduction

This feature is a pure refactor. Every non-test TypeScript source file in the monorepo is reduced to at most 150 lines by splitting files by responsibility inside the same folder. No behavior, public API, deterministic ID, or rollback guarantee changes. Existing tests stay unchanged except for import paths. A new length check enforces the limit with no exemptions.

Files over the limit before this work (line counts):

| File | Lines |
|---|---|
| packages/morpheus-ast-core/src/contracts.ts | 689 |
| apps/infrashield-chaos/src/adapter.ts | 652 |
| apps/necro-compiler-game/src/adapter.ts | 623 |
| packages/morpheus-ast-core/src/topology/index.ts | 426 |
| packages/morpheus-ast-core/src/security/ingestion.ts | 421 |
| packages/morpheus-ast-core/src/blast-radius/fault-injector.ts | 386 |
| packages/morpheus-ast-core/src/bedrock-advisor/index.ts | 326 |
| packages/morpheus-ast-core/src/remediation/unusedVariable.ts | 302 |
| packages/morpheus-ast-core/src/mutator/bugfix-generator.ts | 300 |
| packages/morpheus-ast-core/src/topology/exceptions.ts | 278 |
| packages/morpheus-ast-core/src/remediation/uncaughtException.ts | 241 |
| packages/morpheus-ast-core/src/topology/naming.ts | 229 |
| packages/morpheus-ast-core/src/mutator/index.ts | 220 |
| apps/necro-compiler-game/src/mock/dungeonLayout.ts | 220 |
| packages/morpheus-ast-core/src/mutator/diff.ts | 197 |
| apps/infrashield-chaos/src/layout/forceLayout.ts | 172 |

## Glossary

- **Monorepo**: The repository containing `packages/`, `apps/`, and `site/`.
- **Source_File**: A `.ts` or `.tsx` file under `packages/`, `apps/`, or `site/`, excluding `dist`, `node_modules`, `__tests__`, `tests/`, and files matching `*.test.*`.
- **Length_Limit**: 150 lines per Source_File.
- **Core**: The package at `packages/morpheus-ast-core/`.
- **Contracts_Barrel**: The file `packages/morpheus-ast-core/src/contracts.ts`.
- **Contracts_Domain_Files**: The files under `packages/morpheus-ast-core/src/contracts/` that hold the declarations formerly in the Contracts_Barrel.
- **Core_Index**: The file `packages/morpheus-ast-core/src/index.ts`.
- **Adapter**: The file `apps/*/src/adapter.ts`, the composition root of each app.
- **Adapter_Helpers**: The files under `apps/*/src/adapter/` that hold pure helper functions moved out of an Adapter.
- **Length_Checker**: The script `scripts/check-file-length.mjs`.
- **Lint_Length**: The root package script `lint:length`.
- **Roundtrip_Guard_Hook**: The Agent Hook defined in `.kiro/hooks/ast-roundtrip-guard.json`.
- **Boundary_Checker**: The script run by `pnpm run lint:boundaries`.
- **Final_Verification_Suite**: The set of `lint:boundaries`, `lint:length`, typecheck of all packages, all tests, `pnpm run build:cli`, and both app builds.
- **Splice_Mutator**: The code under `packages/morpheus-ast-core/src/mutator/` that applies surgical line-range splices and records rollback data.

## Requirements

### Requirement 1: File Length Limit

**User Story:** As a maintainer, I want every Source_File at or under the Length_Limit, so that files stay small and reviewable.

#### Acceptance Criteria

1. WHEN the refactor is complete, THE Monorepo SHALL contain zero Source_Files longer than 150 lines.
2. THE Monorepo SHALL split each over-limit Source_File by responsibility into new files located in the same folder as the original file, except for the Contracts_Barrel and Adapter splits defined in Requirements 2 and 3.
3. WHEN a split produces a new file longer than 150 lines, THE Monorepo SHALL split that file further until every resulting Source_File is at most 150 lines.
4. THE Monorepo SHALL contain no allowlist, exemption list, or per-file override for the Length_Limit.
5. THE Monorepo SHALL keep every existing exported identifier name unchanged, with no renames.

### Requirement 2: Contracts Barrel

**User Story:** As a consumer of Core, I want the contracts public API unchanged, so that apps and the CLI keep compiling without edits.

#### Acceptance Criteria

1. THE Contracts_Barrel SHALL consist only of `export *` statements that re-export the Contracts_Domain_Files.
2. THE Contracts_Domain_Files SHALL each contain at most 150 lines.
3. WHERE a contracts domain exceeds 150 lines, THE Contracts_Domain_Files SHALL split that domain into multiple files.
4. THE Contracts_Barrel SHALL export exactly the same set of names, with the same types, as before the refactor.
5. THE Core_Index SHALL export exactly the same set of names as before the refactor.
6. WHEN an app or the CLI imports from the Contracts_Barrel, THE Monorepo SHALL resolve each import without any change to the importing file's import path.

### Requirement 3: Adapter Composition Root

**User Story:** As an app maintainer, I want each Adapter to remain the composition root, so that the boundary rules still hold.

#### Acceptance Criteria

1. THE Adapter SHALL retain the adapter class and its factory function.
2. THE Adapter_Helpers SHALL contain the pure helper functions moved out of the Adapter, with one responsibility per file.
3. THE Adapter SHALL remain the only app file that imports `packages/morpheus-ast-core/src/index`, to call `createEngine()`.
4. THE Adapter_Helpers SHALL import from Core only through the Contracts_Barrel.
5. THE app UI code SHALL import engine functionality only from `./adapter`.
6. THE Adapter SHALL export the same names, with the same signatures, as before the refactor.

### Requirement 4: Behavior Preservation

**User Story:** As a maintainer, I want behavior to stay identical, so that the refactor carries no regression risk.

#### Acceptance Criteria

1. THE Monorepo SHALL preserve the logic of every moved function, with no changes to control flow, constants, or outputs.
2. THE Core SHALL produce the same deterministic IDs for the same inputs as before the refactor.
3. THE Splice_Mutator SHALL preserve the splice ordering, conflict detection, and `RollbackRecord` creation unchanged.
4. WHEN a mutation is followed by its rollback, THE Splice_Mutator SHALL return source text identical byte for byte to the original.
5. WHERE Core code parses source with Tree-sitter, THE Core SHALL release each tree with `tree.delete()` inside a `try/finally` block, as before the refactor.
6. THE Monorepo SHALL keep existing test files unchanged except for import-path edits.
7. THE Monorepo SHALL contain no use of the TypeScript type `any` in new or modified files.

### Requirement 5: Core Isolation

**User Story:** As a maintainer, I want the Core to stay isolated, so that the Skeleton Crew rules still hold.

#### Acceptance Criteria

1. THE Core SHALL contain no import from a path under `apps/`.
2. THE Core SHALL contain no UI rendering dependencies in `package.json`.
3. THE Core SHALL contain no domain vocabulary prohibited by the workspace rules in any identifier or comment of new or modified files.
4. WHEN `pnpm run lint:boundaries` runs after the refactor, THE Boundary_Checker SHALL report zero violations.
5. THE Monorepo SHALL keep `strict: true` in every `tsconfig.json`.

### Requirement 6: Length Check Script

**User Story:** As a maintainer, I want an automated length check, so that the limit is enforced after this refactor.

#### Acceptance Criteria

1. THE Length_Checker SHALL exist at `scripts/check-file-length.mjs`.
2. WHEN the Length_Checker runs, THE Length_Checker SHALL scan every Source_File under `packages/`, `apps/`, and `site/`.
3. THE Length_Checker SHALL exclude `dist`, `node_modules`, `__tests__`, `tests/`, and files matching `*.test.*` from the scan.
4. IF a Source_File exceeds 150 lines, THEN THE Length_Checker SHALL print the file path and its line count and exit with a non-zero status.
5. WHEN every Source_File is at most 150 lines, THE Length_Checker SHALL exit with status 0.
6. THE Length_Checker SHALL apply the Length_Limit to every Source_File with no exemptions.
7. THE root `package.json` SHALL define the script `lint:length` that runs the Length_Checker.
8. THE root `package.json` SHALL include `lint:length` in the existing lint flow alongside `lint:boundaries`.
9. THE Roundtrip_Guard_Hook command SHALL run `lint:length` in addition to its existing checks.

### Requirement 7: Staged Verification

**User Story:** As a maintainer, I want staged verification, so that regressions are caught close to the change.

#### Acceptance Criteria

1. WHEN a Source_File has been split, THE refactor process SHALL run the typecheck and the tests of the affected package before starting the next split.
2. IF the typecheck or an affected-package test fails after a split, THEN THE refactor process SHALL fix the split before starting the next split.
3. WHEN all splits are complete, THE refactor process SHALL run the Final_Verification_Suite once.
4. THE Final_Verification_Suite SHALL pass with zero failures.
5. WHEN the Final_Verification_Suite completes, THE refactor process SHALL report the before and after line count of every file listed in the Introduction table.

### Requirement 8: Dungeon Layout Split

**User Story:** As a maintainer, I want the necro dungeon layout split like every other file, so that no file is left over the limit.

#### Acceptance Criteria

1. THE Monorepo SHALL split `apps/necro-compiler-game/src/mock/dungeonLayout.ts` into files of at most 150 lines each.
2. THE split of `dungeonLayout.ts` SHALL keep the same exported names and the same layout output for the same inputs.
3. THE split of `dungeonLayout.ts` SHALL be subject to the Length_Checker with no exemption.
