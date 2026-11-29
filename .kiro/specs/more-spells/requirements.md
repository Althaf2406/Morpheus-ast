# Requirements Document

## Introduction

This feature adds three detectors to the core engine, each with a deterministic surgical remediation produced by `planRemediation`: LOOSE_EQUALITY (LOW), EMPTY_CATCH (MEDIUM) and VAR_DECLARATION (LOW). Detection runs in the topology/ingestion path and yields deterministic finding IDs. Every remediation is a Surgical Line-Range Splice with a rollback record. The feature also updates the sample repository and its test counts, adds three NECRO monsters with Grimoire spell names, adds readable labels to the InfraShield Security Findings panel, adds CLI abbreviations, and updates documentation.

## Glossary

- **Core_Engine**: The headless package `packages/morpheus-ast-core`, accessed only through `contracts.ts`.
- **Detector**: A Core_Engine analysis step that produces findings for one rule during topology/ingestion.
- **Finding**: A `SecurityScanResult` produced by a Detector.
- **Remediation_Planner**: The `planRemediation` function of the Core_Engine, which returns splices and a rollback record for a Finding.
- **Splice**: A `SpliceRange` of `{ startIndex, endIndex, replacement }` applied by the mutator.
- **Rollback_Record**: The record of original text segments that reverses a Splice batch.
- **LOOSE_EQUALITY**: A rule that flags use of `==` and `!=` operators.
- **EMPTY_CATCH**: A rule that flags a `catch` clause whose block contains no statements.
- **VAR_DECLARATION**: A rule that flags `var` declarations.
- **Function_Scope**: The body of one function, excluding the bodies of nested functions.
- **Loop_Body**: The body of a `for`, `for-in`, `for-of`, `while` or `do-while` statement.
- **Sample_Repo**: The bundled example repository used by the apps, the CLI and the tests.
- **NECRO_App**: The application `apps/necro-compiler-game`.
- **InfraShield_App**: The application `apps/infrashield-chaos`.
- **Grimoire**: The NECRO_App panel that lists spell names for remediations.
- **Monster**: A NECRO_App enemy that represents one finding category.
- **CLI**: The Morpheus command-line tool.
- **Boundary_Lint**: The root script `pnpm run lint:boundaries`.

## Requirements

### Requirement 1: Loose equality detection

**User Story:** As a developer, I want loose equality operators detected, so that I can replace them with strict operators.

#### Acceptance Criteria

1. WHEN a function contains `==` or `!=` comparisons, THE Detector SHALL produce exactly one LOOSE_EQUALITY Finding of severity LOW for that function.
2. THE Detector SHALL include the count of loose comparisons in the title or description of each LOOSE_EQUALITY Finding.
3. WHEN a comparison has the literal `null` as either operand, THE Detector SHALL exclude that comparison from the LOOSE_EQUALITY count.
4. IF every loose comparison in a function has the literal `null` as an operand, THEN THE Detector SHALL produce no LOOSE_EQUALITY Finding for that function.
5. WHEN the Remediation_Planner receives a LOOSE_EQUALITY Finding, THE Remediation_Planner SHALL return one Splice per counted operator.
6. THE Remediation_Planner SHALL limit each LOOSE_EQUALITY Splice range to the operator token, replacing `==` with `===` and `!=` with `!==`.
7. WHEN a LOOSE_EQUALITY remediation is applied, THE Core_Engine SHALL leave every `== null` and `!= null` comparison byte-identical.

### Requirement 2: Empty catch detection

**User Story:** As a developer, I want empty catch blocks detected, so that errors are no longer swallowed silently.

#### Acceptance Criteria

1. WHEN a `catch` block contains no statements, THE Detector SHALL produce an EMPTY_CATCH Finding of severity MEDIUM.
2. WHEN a `catch` block contains only comments, THE Detector SHALL treat the block as empty.
3. WHEN an EMPTY_CATCH `catch` clause is a direct child of a Loop_Body, THE Detector SHALL produce no Finding for that clause.
4. WHEN the nearest enclosing function boundary is found before a Loop_Body while walking the ancestors of a `catch` clause, THE Detector SHALL ignore any Loop_Body beyond that boundary and produce the Finding.
5. WHEN the Remediation_Planner receives an EMPTY_CATCH Finding, THE Remediation_Planner SHALL insert the statement `throw new Error("<function name> failed", { cause: <binding> });` inside the block.
6. WHERE the project already uses an `errorCause` option, THE Remediation_Planner SHALL insert the alternative form of the statement that matches that option.
7. WHEN the `catch` clause has no binding, THE Remediation_Planner SHALL add the binding `error` to the clause in the same Splice batch.
8. THE Remediation_Planner SHALL indent the inserted statement to match the indentation of the surrounding code.
9. THE Core_Engine SHALL include an example test for an empty `catch` clause directly inside a loop body that expects no Finding.

### Requirement 3: Var declaration detection

**User Story:** As a developer, I want `var` declarations detected, so that I can move to block-scoped declarations safely.

#### Acceptance Criteria

1. WHEN a function contains a `var` declaration that is safe to convert, THE Detector SHALL produce a VAR_DECLARATION Finding of severity LOW.
2. WHEN no declared name in a `var` declaration is reassigned or updated in the Function_Scope, THE Remediation_Planner SHALL replace the `var` keyword with `const`.
3. WHEN at least one declared name is reassigned or updated in the Function_Scope, THE Remediation_Planner SHALL replace the `var` keyword with `let`.
4. THE Detector SHALL treat a name as reassigned or updated when it is the target of `=`, a compound assignment, `++`, `--`, a destructuring assignment, or a `for-in` or `for-of` loop head.
5. IF a name declared by a `var` declaration is used before that declaration in the same Function_Scope, THEN THE Detector SHALL skip that declaration without producing a Finding or an error.
6. WHEN one `var` declaration is skipped, THE Detector SHALL still report every other safe `var` declaration in the same function.
7. THE Remediation_Planner SHALL limit each VAR_DECLARATION Splice range to the `var` keyword.
8. IF any name declared by a `var` declaration is referenced outside the block where that `var` declaration appears, THEN THE Detector SHALL skip that declaration without producing a Finding or an error (for example, `if (a) { var x = 1 } return x;`).
9. IF a name declared by a `var` declaration is declared with `var` more than once in the same Function_Scope, THEN THE Detector SHALL skip every `var` declaration of that name without producing a Finding or an error.
10. WHEN a `var` declaration is skipped under criterion 8 or 9, THE Detector SHALL still report every other safe `var` declaration in the same function.

### Requirement 4: Determinism and splice safety

**User Story:** As an engine maintainer, I want deterministic detection and remediation, so that results are reproducible and verifiable.

#### Acceptance Criteria

1. THE Detector SHALL run for the three new rules in the topology/ingestion path.
2. WHEN the same source is analyzed twice, THE Detector SHALL produce the same Finding IDs in the same order.
3. THE Remediation_Planner SHALL return the same Splices and Rollback_Record for the same Finding and source on every call.
4. THE Core_Engine SHALL apply every new remediation through the Surgical Line-Range Splice mechanism in descending `startIndex` order.
5. IF two Splices in one batch overlap, THEN THE Core_Engine SHALL throw `SpliceConflictError`.
6. THE Core_Engine SHALL release every Tree-sitter tree with `tree.delete()` in a `finally` block.
7. THE Core_Engine SHALL expose the new rules only through types in `contracts.ts`.

### Requirement 5: Remediation tests

**User Story:** As a maintainer, I want property-based and example tests for each remediation, so that the mutation contract is verified.

#### Acceptance Criteria

1. THE Core_Engine SHALL include a fast-check property test per new remediation asserting that the targeted Finding is absent after re-analysis of the remediated source.
2. THE Core_Engine SHALL include a fast-check property test per new remediation asserting that the remediated source parses with zero syntax errors.
3. THE Core_Engine SHALL include a fast-check property test per new remediation asserting that rollback restores the original source byte-for-byte.
4. THE Core_Engine SHALL include a fast-check property test asserting that LOOSE_EQUALITY remediation never changes a `== null` or `!= null` comparison.
5. THE Core_Engine SHALL include example tests for tricky inputs, including comment-only catch blocks, catch clauses without a binding, nested functions inside loops, destructuring reassignment, `for-of` reassignment and use-before-declaration.
6. THE Core_Engine SHALL include a fast-check property test asserting that a `var` declaration whose name is referenced outside its declaring block produces no VAR_DECLARATION Finding.
7. THE Core_Engine SHALL include a fast-check property test asserting that a name declared with `var` more than once in one Function_Scope produces no VAR_DECLARATION Finding for that name.
8. THE Core_Engine SHALL include an example test for a `var` declaration referenced outside its declaring block (`if (a) { var x = 1 } return x;`) that expects no Finding.
9. THE Core_Engine SHALL include an example test for a name declared with `var` twice in one function that expects no Finding.
10. THE Core_Engine SHALL treat every property test and example test listed in this document as required, with none marked optional.

### Requirement 6: Sample repository

**User Story:** As a user of the sample repository, I want examples of the new findings, so that the apps and CLI demonstrate them.

#### Acceptance Criteria

1. THE Sample_Repo SHALL contain at least one example that triggers each of LOOSE_EQUALITY, EMPTY_CATCH and VAR_DECLARATION.
2. THE Sample_Repo SHALL keep the existing `routeRequest` UNCAUGHT_EXCEPTION Finding.
3. WHEN the Sample_Repo changes, THE Core_Engine SHALL update every test that asserts a Sample_Repo finding or file count to the new values.

### Requirement 7: NECRO monsters and spells

**User Story:** As a NECRO player, I want new monsters and spells for the new findings, so that each finding type appears in the dungeon.

#### Acceptance Criteria

1. WHEN a LOOSE_EQUALITY Finding is loaded, THE NECRO_App SHALL render a Mimic Monster.
2. WHEN an EMPTY_CATCH Finding is loaded, THE NECRO_App SHALL render a Silent Wraith Monster.
3. WHEN a VAR_DECLARATION Finding is loaded, THE NECRO_App SHALL render a Hoisted Revenant Monster.
4. THE NECRO_App SHALL render the three new Monsters with existing shaders and a distinct tint for each Monster.
5. THE Grimoire SHALL list a spell name for each of the three remediations.
6. THE NECRO_App SHALL obtain Finding data only through `./adapter`.

### Requirement 8: InfraShield labels

**User Story:** As an InfraShield user, I want readable labels for the new findings, so that the Security Findings panel is understandable.

#### Acceptance Criteria

1. WHEN a Finding of a new rule is listed, THE InfraShield_App SHALL display a readable label for that rule in the Security Findings panel.
2. THE InfraShield_App SHALL limit its change for the new rules to those labels.

### Requirement 9: CLI abbreviations

**User Story:** As a CLI user, I want short names for the new rules, so that I can select them quickly.

#### Acceptance Criteria

1. WHEN the CLI receives the abbreviation `loose-eq`, THE CLI SHALL select the LOOSE_EQUALITY rule.
2. WHEN the CLI receives the abbreviation `empty-catch`, THE CLI SHALL select the EMPTY_CATCH rule.
3. WHEN the CLI receives the abbreviation `var`, THE CLI SHALL select the VAR_DECLARATION rule.
4. IF the CLI receives an unknown abbreviation, THEN THE CLI SHALL print an error that lists the valid abbreviations.

### Requirement 10: Documentation and quality gates

**User Story:** As a maintainer, I want documentation and quality gates updated, so that the change is releasable.

#### Acceptance Criteria

1. THE documentation SHALL describe the three new rules in `docs/KIRO_USAGE.md` and `README.md`.
2. THE Core_Engine SHALL keep every new or changed source file under 150 lines.
3. THE Core_Engine SHALL contain no use of the TypeScript type `any`.
4. THE Core_Engine SHALL contain no domain-specific vocabulary in identifiers or comments.
5. WHEN the change is complete, THE Boundary_Lint SHALL report zero violations.
6. WHEN the change is complete, THE typecheck command SHALL report zero errors.
7. WHEN the change is complete, every test in the workspace SHALL pass.
