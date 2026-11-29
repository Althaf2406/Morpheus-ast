# Implementation Plan: more-spells

## Overview

Adds three detectors (LOOSE_EQUALITY, EMPTY_CATCH, VAR_DECLARATION) and three deterministic remediation planners to `packages/morpheus-ast-core` (TypeScript), then updates the sample repository, NECRO app, InfraShield labels, CLI abbreviations and docs. Order: contracts, fact collectors (including the VAR_DECLARATION skip rules), ingestion wiring, planners, dispatch, consumers, then the quality gates. Every test task is required (Requirement 5.10).

Constraints for every task:
- Each new or changed source file stays under 150 lines, with no `any` and no domain vocabulary in `packages/morpheus-ast-core` identifiers or comments (Requirements 10.2, 10.3, 10.4). If `topology/varDeclaration.ts` would exceed 150 lines, move the scope-scanning helpers into a new `topology/varScope.ts`.
- All mutations are Surgical Line-Range Splices through the existing `SurgicalMutator`. No `.replace()` or template-literal patching of source text outside a `SpliceRange.replacement`.
- Apps import the core only through `adapter.ts` and `contracts`. The core never imports from `apps/`.
- Property tests use `fast-check` with at least 100 runs and are tagged `Feature: more-spells, Property {n}: {title}`.

## Tasks

- [x] 1. Extend contracts with the new categories and fact fields
  - In `packages/morpheus-ast-core/src/contracts.ts`, append `LOOSE_EQUALITY`, `EMPTY_CATCH`, `VAR_DECLARATION` to `FindingCategory`.
  - Add `VarDeclarationFact` (`range`, `names`, `isReassigned`) and the `FunctionNode` fields `looseEqualityCount`, `emptyCatchClauses`, `varDeclarations`.
  - Update every existing `FunctionNode` literal (core source, tests, fixtures, apps, CLI, site) to supply the new fields with empty defaults so everything still compiles.
  - _Requirements: 4.7, 10.3_

- [x] 2. Implement detection in topology and ingestion
  - [x] 2.1 Create `topology/looseEquality.ts`
    - Implement `collectLooseEqualityFacts(fnNode)`. Count `==` and `!=` binary expressions and skip nested function-like nodes. Exclude any comparison with a `null` literal operand.
    - _Requirements: 1.1, 1.3, 1.4_

  - [x] 2.2 Create `topology/emptyCatch.ts`
    - Implement `collectEmptyCatchFacts(fnNode, sourceFile)`. Return `SourceRange[]` for catch clauses with zero statements (comment-only counts as empty).
    - Walk ancestors from each clause and stop at the first loop or function boundary. Report the clause only if that boundary is the function.
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [x] 2.3 Create `topology/varDeclaration.ts`
    - Implement `collectVarDeclarationFacts(fnNode, sourceFile)`. Collect declared names, including destructured ones.
    - Compute `isReassigned` from `=`, compound assignment, `++`/`--`, destructuring assignment and `for-in`/`for-of` heads, within the Function_Scope only.
    - Silently skip a declaration whose name is referenced before it. Still report the other declarations.
    - Treat non-reference identifiers (property access names, property keys, labels) as non-references in every scan.
    - _Requirements: 3.1, 3.4, 3.5, 3.6_

  - [x] 2.4 Implement the outside-block-reference skip rule in `topology/varDeclaration.ts`
    - Determine the declaring block of each `var` statement: the nearest ancestor `Block`, `CaseBlock` or `ModuleBlock`, stopping at the function body (a statement directly in the function body has the whole Function_Scope as its block).
    - Scan the Function_Scope, excluding nested function-like nodes, for identifiers matching any declared name whose `[getStart, getEnd)` lies outside the declaring block. If one is found, skip the whole statement silently (no Finding, no error), for example `if (a) { var x = 1 } return x;`.
    - A skip is local to one statement and must not affect other safe declarations in the same function.
    - _Requirements: 3.8, 3.10_

  - [x] 2.5 Implement the duplicate-`var` skip rule in `topology/varDeclaration.ts`
    - Add one pre-pass over the Function_Scope (stopping at nested function-like nodes) that builds a `Map<string, number>` of `var` bindings per name. Count every `var` binding, including `for (var i ...)`, `for-in` and `for-of` heads and `var` declarations in inner blocks.
    - Skip every `var` statement that declares a name with a count greater than 1, silently (no Finding, no error). A multi-name statement is skipped as a unit when any one of its names is duplicated.
    - Keep this skip independent of the other two skip predicates and of other statements, so every other safe declaration is still reported.
    - _Requirements: 3.9, 3.10_

  - [x] 2.6 Wire collectors into `topology/index.ts` and `security/ingestion.ts`
    - Call the three collectors in `extractFunctions()` and populate the new `FunctionNode` fields.
    - Add three branches in `runInternalAnalysis`. LOOSE_EQUALITY is LOW, uses `fn.range` and includes the count in the title or description. EMPTY_CATCH is MEDIUM, one finding per clause, using the clause range. VAR_DECLARATION is LOW, one per declaration, using the statement range.
    - Use deterministic finding IDs (stable key suffixes and order).
    - _Requirements: 1.1, 1.2, 2.1, 3.1, 4.1, 4.2_

  - [x] 2.7 Write property test for loose-equality counting
    - **Property 1: Loose-equality count excludes null-operand comparisons**
    - File: `tests/pbt/loose-equality.pbt.test.ts`
    - **Validates: Requirements 1.1, 1.2, 1.3, 1.4**

  - [x] 2.8 Write property test for empty-catch detection
    - **Property 4: Empty-catch detection respects loop adjacency and function boundaries**
    - File: `tests/pbt/empty-catch.pbt.test.ts`
    - **Validates: Requirements 2.1, 2.2, 2.3, 2.4**

  - [x] 2.9 Write property test for use-before-declaration skipping
    - **Property 8: Use-before-declaration skips only the affected declaration**
    - File: `tests/pbt/var-declaration.pbt.test.ts`
    - **Validates: Requirements 3.5, 3.6, 3.10**

  - [x] 2.10 Write property test for finding ID determinism
    - **Property 10: Same source analyzed twice yields identical ordered Finding IDs**
    - File: `tests/pbt/new-rules-common.pbt.test.ts`
    - **Validates: Requirements 4.2**

  - [x] 2.11 Write property test for the outside-block-reference skip
    - **Property 17: Var referenced outside its declaring block yields no Finding**
    - File: `tests/pbt/var-declaration.pbt.test.ts`
    - Generator: declare a name with `var` inside an inner block (`if`, `else`, `for`, `while`, `try`, `catch`, `switch` case or bare block), reference it outside that block in the same Function_Scope, and add other independently safe `var` declarations. Draw names from a small pool so cross-block references occur often.
    - Assert no VAR_DECLARATION Finding for the declaration, no throw, and that exactly the other safe declarations still produce a Finding.
    - **Validates: Requirements 3.8, 3.10, 5.6**

  - [x] 2.12 Write property test for the duplicate-`var` skip
    - **Property 18: Name declared with var more than once yields no Finding**
    - File: `tests/pbt/var-declaration.pbt.test.ts`
    - Generator: declare one name with `var` two or more times in one Function_Scope (function level, nested blocks, `for`/`for-in`/`for-of` heads) and add other independently safe `var` declarations. Draw names from a small pool so collisions occur often.
    - Assert no VAR_DECLARATION Finding for any declaration of that name, no throw, and that exactly the other safe declarations still produce a Finding.
    - **Validates: Requirements 3.9, 3.10, 5.7**

- [x] 3. Implement remediation planners and dispatch
  - [x] 3.1 Create `remediation/looseEquality.ts`
    - Implement `planLooseEqualityFix`. Emit one splice per counted operator token (`==` to `===`, `!=` to `!==`) and leave `null` comparisons untouched. Return `null` if none are found.
    - _Requirements: 1.5, 1.6, 1.7, 4.4_

  - [x] 3.2 Create `remediation/emptyCatch.ts`
    - Implement `planEmptyCatchFix`. Locate the clause by `finding.range.startIndex` and insert a zero-width `throw new Error(...)` just inside the opening brace. Use the Cause_Form or Plain_Form according to `errorCause`.
    - Reuse indentation and identifier helpers from `remediation/uncaughtException.ts` so the indentation matches.
    - When the clause has no binding, add one in the same batch (default `error`, via `chooseIdentifier`).
    - _Requirements: 2.5, 2.6, 2.7, 2.8, 4.4_

  - [x] 3.3 Create `remediation/varDeclaration.ts`
    - Implement `planVarDeclarationFix`. Locate the statement by range and replace only the `var` keyword token with `const` or `let`. Recompute reassignment from the fresh source file.
    - _Requirements: 3.2, 3.3, 3.7, 4.4_

  - [x] 3.4 Dispatch the new categories in `remediation/index.ts`
    - Accept the three new categories and route them to the new planners. Keep `findEnclosingFunction` unchanged.
    - _Requirements: 1.5, 2.5, 3.2, 4.3_

  - [x] 3.5 Write property test for one splice per operator
    - **Property 2: Loose-equality remediation produces one splice per counted operator**
    - File: `tests/pbt/loose-equality.pbt.test.ts`
    - **Validates: Requirements 1.5, 1.6**

  - [x] 3.6 Write property test for null comparison preservation
    - **Property 3: Loose-equality remediation never touches null comparisons**
    - File: `tests/pbt/loose-equality.pbt.test.ts`
    - **Validates: Requirements 1.7, 5.4**

  - [x] 3.7 Write property test for empty-catch throw form
    - **Property 5: Empty-catch remediation inserts a correctly-formed throw with the chosen cause form**
    - File: `tests/pbt/empty-catch.pbt.test.ts`
    - **Validates: Requirements 2.5, 2.6, 2.7**

  - [x] 3.8 Write property test for empty-catch indentation
    - **Property 6: Empty-catch remediation indentation matches the surrounding code**
    - File: `tests/pbt/empty-catch.pbt.test.ts`
    - **Validates: Requirements 2.8**

  - [x] 3.9 Write property test for const/let selection
    - **Property 7: Var-declaration keyword choice matches reassignment**
    - File: `tests/pbt/var-declaration.pbt.test.ts`
    - **Validates: Requirements 3.1, 3.2, 3.3, 3.4**

  - [x] 3.10 Write property test for keyword-only splice
    - **Property 9: Var-declaration remediation touches only the `var` keyword**
    - File: `tests/pbt/var-declaration.pbt.test.ts`
    - **Validates: Requirements 3.7**

  - [x] 3.11 Write property test for planning determinism
    - **Property 11: Remediation planning is deterministic**
    - File: `tests/pbt/new-rules-common.pbt.test.ts`
    - **Validates: Requirements 4.3**

  - [x] 3.12 Write property test for the Fix Property
    - **Property 12: Every new remediation satisfies the Fix Property**
    - File: `tests/pbt/new-rules-common.pbt.test.ts`
    - **Validates: Requirements 4.4, 5.2**

  - [x] 3.13 Write property test for the Preservation Property
    - **Property 13: Every new remediation satisfies the Preservation Property**
    - File: `tests/pbt/new-rules-common.pbt.test.ts`
    - **Validates: Requirements 4.4, 5.3**

  - [x] 3.14 Write property test for finding removal after remediation
    - **Property 14: Every new remediation removes its own Finding on re-analysis**
    - File: `tests/pbt/new-rules-common.pbt.test.ts`
    - **Validates: Requirements 5.1**

  - [x] 3.15 Write unit tests for loose equality
    - File: `tests/pbt/loose-equality.unit.test.ts`. Cover mixed null and non-null comparisons, and a function whose only comparisons are against `null` (no finding).
    - _Requirements: 1.3, 1.4, 1.7_

  - [x] 3.16 Write unit tests for empty catch
    - File: `tests/pbt/empty-catch.unit.test.ts`. Cover a comment-only catch, a catch directly inside a loop body (expects no Finding), a catch with no binding, and a nested function inside a loop whose own catch still yields a Finding.
    - _Requirements: 2.2, 2.3, 2.4, 2.7, 2.9, 5.5_

  - [x] 3.17 Write unit tests for var declaration
    - File: `tests/pbt/var-declaration.unit.test.ts`. Cover destructuring reassignment, `for-of` head reassignment, and use-before-declaration alongside another safe declaration.
    - _Requirements: 3.4, 3.5, 3.6, 5.5_

  - [x] 3.18 Write example test for a `var` referenced outside its declaring block
    - File: `tests/pbt/var-declaration-skips.unit.test.ts`.
    - Assert `function f(a) { if (a) { var x = 1 } return x; }` yields no VAR_DECLARATION Finding and does not throw.
    - Add a companion fixture with an independent function-level `var y = 2;` and assert exactly one Finding, for `y` only.
    - _Requirements: 3.8, 3.10, 5.8_

  - [x] 3.19 Write example test for a name declared with `var` twice
    - File: `tests/pbt/var-declaration-skips.unit.test.ts`.
    - Assert `function f() { var x = 1; var x = 2; return x; }` yields no VAR_DECLARATION Finding and does not throw.
    - Add variants with the second declaration in an inner block and in a `for (var x of xs)` head. Each variant also contains an independent `var y = 3;` that still yields a Finding.
    - _Requirements: 3.9, 3.10, 5.9_

- [x] 4. Update the sample repository
  - [x] 4.1 Add fixtures to `sample-repo/index.ts`
    - Add a non-null `==`/`!=` comparison (keep existing `null` ones), a new function with an empty `catch {}` outside any loop, and a `var` declaration in `DATABASE_CLIENT_SOURCE`. The `var` must not be referenced outside its block nor declared twice, so the skip rules do not hide it.
    - Keep the file count at 3 and the existing `routeRequest` UNCAUGHT_EXCEPTION finding.
    - Add `minLooseEquality`, `minEmptyCatch`, `minVarDeclaration` to `SAMPLE_REPO_EXPECTED` and raise `minFunctions` and `minSecurityFindings` to match.
    - _Requirements: 6.1, 6.2_

  - [x] 4.2 Update sample-repo assertions in tests
    - Update `tests/pbt/sample-repo.test.ts` and every other test, app test or CLI test that asserts sample finding or function counts. Assert at least one finding per new category and keep every existing assertion.
    - _Requirements: 6.1, 6.2, 6.3_

- [x] 5. Add NECRO monsters and Grimoire spells
  - [x] 5.1 Wire the three new monsters in `apps/necro-compiler-game`
    - In `src/adapter.ts`, add the three `EntityType` members and `findingToEntityType` branches: LOOSE_EQUALITY to Mimic, EMPTY_CATCH to Silent Wraith, VAR_DECLARATION to Hoisted Revenant.
    - Add three `MonsterVisualConfig` entries in `entities/monsterConfig.ts` using existing shaders with a distinct tint each. Map them in `shaders/index.ts`.
    - Add three non-empty `LORE_NAME` entries in `hud/loreNames.ts` so the Grimoire lists a spell name per remediation. UI code reads data only through `./adapter`.
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

  - [x] 5.2 Write tests for the monster mapping
    - **Property 15: Finding-category-to-Monster mapping is total and stable**
    - Also check `LORE_NAME` entries for the three new types and distinct tints.
    - **Validates: Requirements 7.1, 7.2, 7.3, 7.4, 7.5**

- [x] 6. Add InfraShield labels
  - [x] 6.1 Add readable labels for the three categories
    - Add entries in the label table used by the Security Findings panel (`SecurityFindingsCard.tsx` or a new `labels.ts`). Change nothing else.
    - _Requirements: 8.1, 8.2_

  - [x] 6.2 Write a test for the label table
    - Assert the panel shows a non-empty label for each new category.
    - _Requirements: 8.1_

- [x] 7. Add CLI abbreviations
  - [x] 7.1 Register `loose-eq`, `empty-catch` and `var`
    - In `packages/morpheus-cli/src` (`target/classify.ts` or a new `rules.ts`), map the abbreviations to LOOSE_EQUALITY, EMPTY_CATCH and VAR_DECLARATION.
    - In `cli/parseArgs.ts` and `errors.ts`, make an unknown abbreviation print an error listing every valid abbreviation.
    - _Requirements: 9.1, 9.2, 9.3, 9.4_

  - [x] 7.2 Write tests for abbreviation selection and the error message
    - **Property 16: Unknown CLI abbreviation error always lists every valid abbreviation**
    - Include examples for the three abbreviations.
    - **Validates: Requirements 9.1, 9.2, 9.3, 9.4**

- [x] 8. Update documentation
  - Describe the three new rules (severity, detection, remediation, CLI abbreviation, NECRO monster and spell, InfraShield label) in `docs/KIRO_USAGE.md` and `README.md`. For VAR_DECLARATION, document the three skip cases: used before declaration, referenced outside the declaring block, and declared more than once.
  - _Requirements: 10.1_

- [x] 9. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 10. Run boundary lint and typecheck
  - Run `pnpm run lint:boundaries` and fix any violation until it reports zero.
  - Run `pnpm run typecheck` (recursive across core, both apps, CLI and site) and fix every error until it reports zero.
  - Check that no new or changed source file exceeds 150 lines and that none contains `any`.
  - _Requirements: 4.7, 10.2, 10.3, 10.4, 10.5, 10.6_

- [x] 11. Run the full test suite
  - Run `pnpm test` (core Jest, CLI and site Vitest).
  - Run `pnpm --filter infrashield-chaos run test` and `pnpm --filter necro-compiler-game run test`.
  - Fix any failure until the core, both apps, the CLI and the site all pass.
  - _Requirements: 10.7_

## Notes

- No task is optional. Every test sub-task is required and must be implemented (Requirement 5.10).
- The root `pnpm test` script covers only core, CLI and site, so the two apps need their own test commands in task 11.
- Properties 10 to 14 apply to all three rules and share `tests/pbt/new-rules-common.pbt.test.ts`. This file is an addition to the design's file layout, as is `tests/pbt/var-declaration-skips.unit.test.ts`.
- Properties 17 and 18 live in `tests/pbt/var-declaration.pbt.test.ts`, together with Properties 7, 8 and 9. Tasks that write the same file sit in different waves.
- Each task references requirements for traceability.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3", "5.1", "6.1", "7.1"] },
    { "id": 2, "tasks": ["2.4", "2.6", "5.2", "6.2", "7.2"] },
    { "id": 3, "tasks": ["2.5", "3.1", "3.2", "3.3", "2.7", "2.8", "2.9", "2.10"] },
    { "id": 4, "tasks": ["3.4", "2.11"] },
    { "id": 5, "tasks": ["3.5", "3.7", "3.9", "3.11", "3.15", "3.16", "3.17", "3.18", "4.1"] },
    { "id": 6, "tasks": ["3.6", "3.8", "3.10", "3.12", "3.19", "4.2", "8"] },
    { "id": 7, "tasks": ["3.13", "2.12"] },
    { "id": 8, "tasks": ["3.14"] },
    { "id": 9, "tasks": ["9"] },
    { "id": 10, "tasks": ["10"] },
    { "id": 11, "tasks": ["11"] }
  ]
}
```
