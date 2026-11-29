# Design Document

## Overview

This feature adds three detectors and three matching deterministic remediations to `packages/morpheus-ast-core`, following the exact shape already established by `UNUSED_VARIABLE` and `UNCAUGHT_EXCEPTION` in the `deterministic-remediation` spec:

- **LOOSE_EQUALITY** (severity LOW): flags `==` / `!=` comparisons in a function, excluding comparisons against the literal `null`.
- **EMPTY_CATCH** (severity MEDIUM): flags a `catch` clause whose block has no statements (comment-only counts as empty), except when the clause sits directly inside a `Loop_Body`.
- **VAR_DECLARATION** (severity LOW): flags a `var` declaration that is safe to convert to `const`/`let`. A declaration is skipped (silently, with no Finding and no error) when any of its names is (a) used before the declaration's own position, (b) referenced outside the block where the declaration appears, or (c) declared with `var` more than once in the same Function_Scope.

Detection happens in the topology/ingestion path (`topology/index.ts` computes per-function facts; `security/ingestion.ts` turns facts into `SecurityScanResult` findings), exactly where `unusedVariables` and `hasUncaughtException` are computed and surfaced today. Each remediation is implemented as a pure planner module under `remediation/`, dispatched from the existing `planRemediation` in `remediation/index.ts`. Every remediation returns a `MutationRequest` of `SpliceRange`s applied through the existing `SurgicalMutator`, so Requirement 4 (determinism, descending-order application, `SpliceConflictError`, `tree.delete()` cleanup) is satisfied by reusing existing, already-tested infrastructure rather than rebuilding it.

**Resolution of the open question raised in requirements.md**: `contracts.ts` gains three **new** `FindingCategory` members — `LOOSE_EQUALITY`, `EMPTY_CATCH`, `VAR_DECLARATION` — appended to the existing union. No existing `FindingCategory` member, `FunctionNode` field, or other exported type is renamed, removed, or redefined; all additions are purely additive so every existing consumer (both apps, the CLI, and all existing tests) keeps compiling and passing unchanged.

No identifier, comment, or string literal introduced by this feature inside `packages/morpheus-ast-core` uses the words spell, monster, dungeon, lambda, chaos, serverless, or SRE (`.kiro/steering/00-skeleton-isolation.md`). The consuming apps keep their own vocabulary.

## Architecture

```
ParsedFile[] ──▶ TopologyCompiler.build()
                    │
                    ├─ extractFunctions() (existing: complexity, unusedVariables, ...)
                    │     also calls:
                    │       collectLooseEqualityFacts(fnNode)      → looseEqualityCount
                    │       collectEmptyCatchFacts(fnNode)         → emptyCatchClauses: SourceRange[]
                    │       collectVarDeclarationFacts(fnNode, sf) → varDeclarations: VarDeclarationFact[]
                    │
                    ▼
               FunctionNode (additive fields, see Data Models)
                    │
                    ▼
        SecurityIngestionAdapter.runInternalAnalysis(graph)
                    │  (existing per-function loop, three new `if` branches
                    │   alongside the existing unusedVariables / hasUncaughtException /
                    │   hasCircularDep / cyclomaticComplexity checks)
                    ▼
            SecurityScanResult[] (category: LOOSE_EQUALITY | EMPTY_CATCH | VAR_DECLARATION)
                    │
                    ▼
          planRemediation(finding, sourceText, options?)
                    │
      ┌─────────────┼─────────────┐
      ▼              ▼             ▼
planLooseEqualityFix  planEmptyCatchFix  planVarDeclarationFix
      │              │             │
      └──────────────┴─────────────┘
                    ▼
            MutationRequest { splices: SpliceRange[] }
                    │
                    ▼
     SurgicalMutator.apply / applyToString (existing, unchanged)
```

### File layout

```
packages/morpheus-ast-core/src/
  contracts.ts                          (additive: 3 FindingCategory members, 3 FunctionNode fields)
  topology/
    looseEquality.ts     (new, < 150 lines)  — fact collector for LOOSE_EQUALITY
    emptyCatch.ts        (new, < 150 lines)  — fact collector for EMPTY_CATCH
    varDeclaration.ts    (new, < 150 lines)  — fact collector for VAR_DECLARATION
    index.ts             (modified: wires the three collectors into extractFunctions())
  security/
    ingestion.ts         (modified: three new branches in runInternalAnalysis())
  remediation/
    looseEquality.ts     (new, < 150 lines)  — planner for LOOSE_EQUALITY
    emptyCatch.ts        (new, < 150 lines)  — planner for EMPTY_CATCH
    varDeclaration.ts    (new, < 150 lines)  — planner for VAR_DECLARATION
    index.ts             (modified: dispatch to the three new planners)
  sample-repo/
    index.ts             (modified: new fixture code + updated SAMPLE_REPO_EXPECTED)
packages/morpheus-ast-core/tests/pbt/
  loose-equality.pbt.test.ts   (new)
  empty-catch.pbt.test.ts      (new)
  var-declaration.pbt.test.ts  (new)
  sample-repo.test.ts          (modified: updated expected counts)

apps/necro-compiler-game/src/
  adapter.ts            (modified: 3 new EntityType members, findingToEntityType branches)
  entities/monsterConfig.ts (modified: 3 new MonsterVisualConfig entries, reusing existing shaders)
  hud/loreNames.ts       (modified: 3 new LORE_NAME entries — the Grimoire spell names)
  shaders/index.ts       (modified: FRAGMENT_SOURCE maps the 3 new types to an existing *.frag.glsl)

apps/infrashield-chaos/src/
  components/panels/SecurityFindingsCard.tsx or a new labels.ts (modified: readable labels only)

packages/morpheus-cli/src/
  target/classify.ts or a new rules.ts (modified: 3 new abbreviations)
  cli/parseArgs.ts / errors.ts (modified: unknown-abbreviation error listing)

docs/KIRO_USAGE.md, README.md (modified: describe the three new rules)
```

## Components and Interfaces

### `contracts.ts` additions

```ts
export type FindingCategory =
  | "VULNERABILITY"
  | "CODE_SMELL"
  | "SECRET_LEAK"
  | "DEPENDENCY_RISK"
  | "UNCAUGHT_EXCEPTION"
  | "UNUSED_VARIABLE"
  | "PROTOTYPE_POLLUTION"
  | "INJECTION"
  | "AUTH_BYPASS"
  | "LOOSE_EQUALITY"      // new
  | "EMPTY_CATCH"         // new
  | "VAR_DECLARATION";    // new

export interface FunctionNode {
  readonly id: string;
  readonly name: string;
  readonly filePath: string;
  readonly range: SourceRange;
  readonly cyclomaticComplexity: number;
  readonly hasCircularDep: boolean;
  readonly unusedVariables: readonly string[];
  readonly hasUncaughtException: boolean;
  readonly uncaughtReasons?: readonly string[];
  readonly parameterCount: number;
  /** Count of `==`/`!=` comparisons, excluding any compared against the literal `null`. */
  readonly looseEqualityCount: number;        // new
  /** One entry per empty `catch` clause eligible for a Finding (excludes loop-adjacent ones). */
  readonly emptyCatchClauses: readonly SourceRange[]; // new
  /** One entry per `var` declaration safe to convert (excludes use-before-declaration cases). */
  readonly varDeclarations: readonly VarDeclarationFact[]; // new
}

/** One safely-convertible `var` declaration found inside a function. */
export interface VarDeclarationFact {
  readonly range: SourceRange;
  /** Names declared by this statement, e.g. ["a", "b"] for `var a = 1, b = 2;`. */
  readonly names: readonly string[];
  /** True when any declared name is reassigned or updated anywhere in the Function_Scope. */
  readonly isReassigned: boolean;
}
```

All three fields are additive on `FunctionNode`; existing object literals that construct a `FunctionNode` (tests included) are updated to supply them, but no existing field changes type or meaning.

### `topology/looseEquality.ts`

```ts
/** Counts `==`/`!=` comparisons in a function, excluding any operand that is the literal `null`. */
export function collectLooseEqualityFacts(fnNode: ts.Node): number;
```

Walks the function body (skipping nested function-like nodes, matching the existing `isFunctionLike` guard used elsewhere in `topology/`), and for every `ts.BinaryExpression` whose operator is `==` (`EqualsEqualsToken`) or `!=` (`ExclamationEqualsToken`), increments the count unless either `left` or `right` is a `ts.NullKeyword` literal.

### `topology/emptyCatch.ts`

```ts
/** Empty (or comment-only) `catch` clauses in a function, excluding ones directly inside a Loop_Body. */
export function collectEmptyCatchFacts(fnNode: ts.Node, sourceFile: ts.SourceFile): SourceRange[];
```

Walks the function body (again stopping at nested function-like nodes — their own catch clauses are analysed when *they* are visited, matching the existing nested-function isolation pattern in `topology/exceptions.ts`). For every `ts.CatchClause` whose `block.statements.length === 0` **and** whose block contains no non-trivia text between its braces (so a comment-only block, which still has `statements.length === 0` in the TypeScript AST, is already covered — no extra text scan is needed because comments are not AST statements), the clause is a candidate. A candidate is excluded when its nearest ancestor that is either a `Loop_Body` (`for`/`for-in`/`for-of`/`while`/`do-while` statement) **or** a function boundary (`isFunctionLike`) is a `Loop_Body` — i.e. the walk up from the catch clause stops at the first loop or function ancestor, and the clause is reported only if that nearest ancestor is the function boundary itself, not a loop.

### `topology/varDeclaration.ts`

```ts
/** Safe-to-convert `var` declarations in a function (unsafe declarations are skipped silently). */
export function collectVarDeclarationFacts(fnNode: FunctionLikeNode, sourceFile: ts.SourceFile): VarDeclarationFact[];
```

For every `ts.VariableStatement` whose declaration list has `declarationList.flags` containing `NodeFlags.None`'s "var" form (i.e. not `let`/`const`, detected via `ts.getCombinedNodeFlags` absent `Let`/`Const`) directly inside the function (not inside a nested function-like node):

1. Collects every declared name (handling simple identifiers; destructuring patterns contribute all bound names).
2. **Duplicate-declaration skip (Requirement 3.9).** Before any per-statement work, one pre-pass over the Function_Scope (stopping at nested function-like nodes) builds a `Map<string, number>` of how many `var` declarators bind each name. This pass counts every `var` binding, including `for (var i ...)`, `for (var k in ...)` and `for (var v of ...)` heads and `var` declarations nested in inner blocks, even though only `VariableStatement`s become facts, because a `var` in a loop head still redeclares the same function-scoped name. A statement is skipped if **any** of its names has a count greater than 1. Because the splice replaces the one `var` keyword of the whole statement, a statement that declares several names is skipped as a unit when any one of them is duplicated. Every other declaration of that name, wherever it appears, is skipped by the same rule, so a duplicated name never yields a Finding.
3. **Outside-block-reference skip (Requirement 3.8).** Determines the *declaring block* of the statement: its nearest ancestor that is a `ts.Block`, `ts.CaseBlock` or `ts.ModuleBlock`, stopping at the function body (for a statement directly in the function body, the declaring block is the function body itself, so every reference in the Function_Scope is inside it). The scan walks the Function_Scope (excluding nested function-like nodes, per the Function_Scope definition) for any `ts.Identifier` whose text equals one of the statement's names and whose `[getStart, getEnd)` lies outside `[block.getStart, block.getEnd)`. Identifiers that are not variable references are ignored: the `name` of a `PropertyAccessExpression`, a `PropertyAssignment`/`MethodDeclaration` key, a `PropertyName` in a binding pattern's property position, and label names. If one is found, the whole statement is skipped. Example: `if (a) { var x = 1 } return x;` is skipped because `x` in `return x` is outside the `if` block.
4. For each declared name, scans the rest of the Function_Scope (excluding nested function-like nodes, matching Requirement 3's "Function_Scope" definition) for: assignment target of `=`/compound assignment, `++`/`--` target, destructuring-assignment target, or `for-in`/`for-of` loop-head binding. Any match sets `isReassigned = true` for that declaration.
5. **Use-before-declaration skip (Requirement 3.5).** Scans backward from the declaration's own position to the start of the Function_Scope for any identifier reference to one of its names (excluding the declaration's own name node, with the same non-reference exclusions as step 3); if found, the whole declaration is skipped.
6. A statement that passes steps 2, 3 and 5 is emitted as a `VarDeclarationFact` with `range` set to the full `var` statement's `SourceRange`, `names` from step 1, and `isReassigned` from step 4.

Each skip decision is local to one statement. A skip never aborts the walk, never throws, and never affects other statements, so every other safe `var` declaration in the same function is still reported (Requirements 3.6, 3.10). The three skip checks are independent predicates evaluated in the order above; a statement skipped by any one of them yields no fact.

### `security/ingestion.ts` additions

Inside `runInternalAnalysis`, three new branches are added to the existing `graph.functions.forEach` loop, parallel to the existing `unusedVariables`/`hasUncaughtException`/`hasCircularDep`/`cyclomaticComplexity` branches:

```ts
if (fn.looseEqualityCount > 0) {
  add(i, "loose-equality", {
    severity: "LOW",
    category: "LOOSE_EQUALITY",
    title: `Loose equality: ${fn.looseEqualityCount} comparison(s) in ${fn.name}`,
    description: `Function "${fn.name}" uses ${fn.looseEqualityCount} loose equality comparison(s) (==/!=); comparisons against null are excluded from this count.`,
  });
}
for (const [index, clause] of fn.emptyCatchClauses.entries()) {
  add(i, `empty-catch-${index}`, {
    severity: "MEDIUM",
    category: "EMPTY_CATCH",
    title: `Empty catch block in: ${fn.name}`,
    description: `A catch clause in function "${fn.name}" has no statements, silently swallowing the error.`,
  });
}
for (const declaration of fn.varDeclarations) {
  add(i, `var-declaration-${declaration.names.join(",")}`, {
    severity: "LOW",
    category: "VAR_DECLARATION",
    title: `var declaration in: ${fn.name}`,
    description: `Function "${fn.name}" declares ${declaration.names.join(", ")} with var; a block-scoped declaration is safer.`,
  });
}
```

The `range` passed to `make()` via `finish`/`add` uses `fn.range` for `LOOSE_EQUALITY` (it describes the whole function, matching the existing pattern for `unusedVariables`/`hasUncaughtException`), and the clause's/declaration's own `SourceRange` for `EMPTY_CATCH` and `VAR_DECLARATION` respectively, so `planRemediation`'s existing `findEnclosingFunction` (which uses `finding.range.startIndex`) locates the right node without any change to `remediation/index.ts`'s dispatch logic.

### `remediation/index.ts` dispatch

```ts
if (finding.category !== "UNUSED_VARIABLE" && finding.category !== "UNCAUGHT_EXCEPTION"
    && finding.category !== "LOOSE_EQUALITY" && finding.category !== "EMPTY_CATCH"
    && finding.category !== "VAR_DECLARATION") {
  return null;
}
...
if (finding.category === "LOOSE_EQUALITY") return planLooseEqualityFix(sourceFile, functionNode, finding);
if (finding.category === "EMPTY_CATCH") return planEmptyCatchFix(sourceFile, functionNode, finding, errorCause);
if (finding.category === "VAR_DECLARATION") return planVarDeclarationFix(sourceFile, functionNode, finding);
```

`findEnclosingFunction` is reused unchanged.

### `remediation/looseEquality.ts`

```ts
export function planLooseEqualityFix(
  sourceFile: ts.SourceFile,
  functionNode: FunctionLikeNode,
  finding: SecurityScanResult
): MutationRequest | null;
```

Re-walks `functionNode` the same way `collectLooseEqualityFacts` does, collecting the operator token (`==`/`!=`) of every non-null-operand loose comparison, each as one zero-length-safe splice: `{ startIndex: token.getStart(sourceFile), endIndex: token.getEnd(), replacement: token-text + "=", description: ... }` (`==` → `===`, `!=` → `!==`). Returns `null` if no such operator is found (defensive; should not happen when called from a real `LOOSE_EQUALITY` finding). Splices are naturally non-overlapping (operators never share text) and are returned in any order — the mutator sorts them descending before applying.

### `remediation/emptyCatch.ts`

```ts
export function planEmptyCatchFix(
  sourceFile: ts.SourceFile,
  functionNode: FunctionLikeNode,
  finding: SecurityScanResult,
  errorCause: boolean
): MutationRequest | null;
```

Locates the `ts.CatchClause` whose range matches `finding.range` (by `startIndex`, mirroring `locateDeclarator`'s offset-first strategy in `remediation/unusedVariable.ts`). Reuses the existing indentation-detection helpers' pattern from `remediation/uncaughtException.ts` (`leadingWhitespaceOf`, `lineStartOf`, `detectIndentUnit`) to compute the insertion indent. Builds:

- If the clause already has a binding identifier, splice 1 is a zero-width insertion just inside the block's opening brace: `\n${indent}${unit}throw new Error("<function name> failed", { cause: <binding> });` (Cause_Form, selected when `errorCause` is true) or `` throw new Error(`<function name> failed: ${String(<binding>)}`); `` (Plain_Form, when `errorCause` is false), reusing the exact Cause_Form/Plain_Form text templates already used by `planUncaughtExceptionFix` for consistency across the codebase.
- If the clause has no binding, a second splice inserts `(error)` (or `(error2)`, etc., reusing `chooseIdentifier`/`collectDeclaredNames` from `remediation/uncaughtException.ts`) right after the `catch` keyword, in the same batch, before the throw-insertion splice in descending-`startIndex` order.

Both splices are zero-width insertions (`startIndex === endIndex`) so they can never overlap with each other or with anything else in the clause.

### `remediation/varDeclaration.ts`

```ts
export function planVarDeclarationFix(
  sourceFile: ts.SourceFile,
  functionNode: FunctionLikeNode,
  finding: SecurityScanResult
): MutationRequest | null;
```

Locates the `ts.VariableStatement` whose range matches `finding.range`. Finds the `var` keyword token (first child of kind `VarKeyword`) and returns one splice replacing exactly that token's `[getStart, getEnd)` range with `"const"` when no declared name in the statement was marked reassigned, or `"let"` otherwise (re-deriving reassignment the same way `collectVarDeclarationFacts` does, or by re-reading it from the finding's matching `VarDeclarationFact` recomputed from the fresh `sourceFile` — the planner must not depend on the original `TopologyGraph`, matching the existing fs-free, state-free contract described in the `deterministic-remediation` design's "Purity and determinism" section).

## Purity and determinism

All three new planners and all three new fact collectors follow the same purity rules already documented for `UNUSED_VARIABLE`/`UNCAUGHT_EXCEPTION` in `.kiro/specs/deterministic-remediation/design.md`: no file-system access, no environment variables, no shared mutable state between calls, and a freshly created `ts.SourceFile` per call (already guaranteed by `remediation/index.ts`'s single call site). `SourceFile` objects created by `ts.createSourceFile` hold no native Tree-sitter handle, so no `tree.delete()` is needed in this code path — that cleanup rule applies only to the separate Tree-sitter WASM entry point (`parser/tree-sitter.ts`), which these three rules do not touch.

## Data Models

```ts
export interface VarDeclarationFact {
  readonly range: SourceRange;
  readonly names: readonly string[];
  readonly isReassigned: boolean;
}
```

(`FunctionNode` additions shown above under Components and Interfaces.)

## Sample repository changes

`sample-repo/index.ts` gains, inside the existing virtual files (keeping file count and the existing `routeRequest` UNCAUGHT_EXCEPTION finding intact, per Requirement 6.2):

- A loose-equality example: in `USER_SERVICE_SOURCE`, change an existing strict check such as `if (data == null) throw new Error("Data is null");` style conditions are already present using `==`/`!=` in a couple of spots (e.g. `if (user == null)` inside `login`); at least one additional `==`/`!=` comparison that is **not** against `null` is added (for example comparing a parsed role or status string) so LOOSE_EQUALITY has a genuine non-null-excluded example, while any pre-existing `== null`/`!= null` usages remain as the "excluded" counter-examples the feature must leave untouched.
- An empty-catch example: `handleLogin`'s existing `catch { return ... }` block in `API_GATEWAY_SOURCE` already returns a value (not empty); a new empty catch is introduced in a small helper (e.g. `handleGetMetrics`'s current catch returns a value too) — a new tiny function is added with a genuinely empty `catch {}` block that is not inside a loop, so it reliably triggers EMPTY_CATCH.
- A var-declaration example: `DATABASE_CLIENT_SOURCE`'s `query` method gets one `var` declaration (e.g. `var attempts = 0;` used later without reassignment, or reassigned in a retry branch) added to exercise VAR_DECLARATION.

`SAMPLE_REPO_EXPECTED` gains three new fields (e.g. `minLooseEquality: 1`, `minEmptyCatch: 1`, `minVarDeclaration: 1`) and `minSecurityFindings`/`minFunctions` are raised to match the new fixture content; `tests/pbt/sample-repo.test.ts` is updated to assert on the new categories and new minimums (Requirement 6.3). No existing assertion (file count = 3, `routeRequest`/`validateUserInput` complexity, `handleGetUsers`/`processWebhook` uncaught-exception, `unusedTimeout` unused-variable) is weakened or removed.

## Error Handling

- Every new fact collector and planner returns an empty array / `null` rather than throwing when the expected AST shape is not found (mirrors `findEnclosingFunction` returning `null` and `planUnusedVariableFix`/`planUncaughtExceptionFix` returning `null` on unresolved targets).
- `collectVarDeclarationFacts`'s use-before-declaration skip (Requirement 3.5), outside-block-reference skip (Requirement 3.8) and duplicate-`var` skip (Requirement 3.9) are silent skips, not error paths, consistent with "SHALL skip ... without producing a Finding or an error."
- Splice-overlap and multi-file-batch errors continue to be enforced solely by the existing `SurgicalMutator` (`SpliceConflictError`, `MutationError`); none of the three new planners need their own overlap checks because each rule's splices are either disjoint operator/keyword tokens (LOOSE_EQUALITY, VAR_DECLARATION) or disjoint zero-width insertions (EMPTY_CATCH).

## Testing Strategy

**Unit/example tests** (new `describe` blocks, one set per rule, under `tests/pbt/` alongside the existing `remediation.unit.test.ts` style):
- EMPTY_CATCH: comment-only catch block (2.2), catch directly inside a loop body produces no Finding (2.9 explicit example), catch clause without a binding gets one added (2.7 example fixture), nested function inside a loop whose own catch is *not* loop-adjacent still gets a Finding (2.4 example).
- VAR_DECLARATION: destructuring reassignment (`({ a } = x)`), `for-of` loop-head reassignment, and use-before-declaration (3.5 example fixture).
- VAR_DECLARATION, referenced outside declaring block: `function f(a) { if (a) { var x = 1 } return x; }` expects no VAR_DECLARATION Finding (Requirement 5.8). A companion fixture with a second, independent `var y = 2;` at function level expects exactly one Finding, for `y` only (3.10).
- VAR_DECLARATION, declared twice: `function f() { var x = 1; var x = 2; return x; }` expects no Finding (Requirement 5.9). Variants: second declaration in an inner block, and second declaration in a `for (var x of xs)` head. A companion independent `var y = 3;` is still reported (3.10).
- Sample repository: each new rule's example triggers at least one finding of that category; `routeRequest`'s UNCAUGHT_EXCEPTION finding is still present (Requirement 6.1, 6.2).
- Adapter/HUD/CLI/InfraShield: fixed small-table checks — category→monster mapping includes the three new pairs, `LORE_NAME`/Grimoire has non-empty entries for the three new types, CLI abbreviation table resolves `loose-eq`/`empty-catch`/`var` to the right rule, InfraShield label table includes the three new categories.

**Property tests** (new files `loose-equality.pbt.test.ts`, `empty-catch.pbt.test.ts`, `var-declaration.pbt.test.ts`, minimum 100 runs each, `fast-check`), covering the properties below. Each test imports `createEngine()` and drives the real `buildTopologyGraph` → `runSecurityScan` → `planRemediation` → `applyMutationToText` → `rollbackMutationText` pipeline on generated TypeScript source text, matching the existing style of `tests/pbt/remediation.pbt.test.ts`.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Loose-equality count excludes null-operand comparisons

For any function body containing a mix of `==`/`!=` comparisons against the literal `null` and `==`/`!=` comparisons against anything else, the LOOSE_EQUALITY finding's reported count equals exactly the number of non-null-operand comparisons, and when that number is zero, no LOOSE_EQUALITY finding is produced for that function.

**Validates: Requirements 1.1, 1.2, 1.3, 1.4**

### Property 2: Loose-equality remediation produces one splice per counted operator

For any function with N counted (non-null) loose comparisons, `planRemediation` on its LOOSE_EQUALITY finding returns exactly N splices, each replacing only the operator token (`==`→`===`, `!=`→`!==`), and applying them changes no character outside those operator tokens.

**Validates: Requirements 1.5, 1.6**

### Property 3: Loose-equality remediation never touches null comparisons

For any source containing both null-operand and non-null-operand loose comparisons, applying the LOOSE_EQUALITY remediation leaves every `== null` and `!= null` substring byte-identical in the mutated source.

**Validates: Requirements 1.7**

### Property 4: Empty-catch detection respects loop adjacency and function boundaries

For any catch clause with an empty or comment-only block, a Finding is produced if and only if the nearest ancestor among {enclosing loop body, enclosing function boundary}, walking outward from the clause, is the function boundary rather than a loop body.

**Validates: Requirements 2.1, 2.2, 2.3, 2.4**

### Property 5: Empty-catch remediation inserts a correctly-formed throw with the chosen cause form

For any EMPTY_CATCH finding and any boolean `errorCause` option, `planRemediation`'s result, once applied, contains a `throw new Error(...)` statement inside the catch block that references the (possibly newly added) catch binding and includes the enclosing function's name, using the Cause_Form when `errorCause` is true and the Plain_Form otherwise; when the original clause had no binding, the applied result also has a binding in the catch clause.

**Validates: Requirements 2.5, 2.6, 2.7**

### Property 6: Empty-catch remediation indentation matches the surrounding code

For any EMPTY_CATCH finding in source using a consistent 2-space, 4-space, or tab indentation style, the inserted throw statement's leading whitespace uses that same indentation unit.

**Validates: Requirements 2.8**

### Property 7: Var-declaration keyword choice matches reassignment

For any safe-to-convert `var` declaration, `planRemediation` replaces the `var` keyword with `const` if and only if none of its declared names is reassigned or updated (by `=`, a compound assignment, `++`, `--`, a destructuring assignment, or a `for-in`/`for-of` loop head) anywhere in the enclosing Function_Scope; otherwise it replaces it with `let`.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4**

### Property 8: Use-before-declaration skips only the affected declaration

For any function containing one `var` declaration whose name is referenced earlier in the same Function_Scope and one or more other, independently safe `var` declarations, the detector produces no Finding (and no error) for the used-before-declared one, while still producing a Finding for every other safe declaration in that function.

**Validates: Requirements 3.5, 3.6, 3.10**

### Property 9: Var-declaration remediation touches only the `var` keyword

For any VAR_DECLARATION finding, `planRemediation`'s splice range covers exactly the `var` keyword token, and applying it changes no character of the statement outside that token.

**Validates: Requirements 3.7**

### Property 10: Same source analyzed twice yields identical ordered Finding IDs

For any source text, running `buildTopologyGraph` followed by `runSecurityScan` twice on the same input produces the same list of finding IDs for the three new categories, in the same order, on both runs.

**Validates: Requirements 4.2**

### Property 11: Remediation planning is deterministic

For any Finding of category LOOSE_EQUALITY, EMPTY_CATCH, or VAR_DECLARATION and any source text, calling `planRemediation` repeatedly with the same arguments returns structurally identical `MutationRequest` values (same splices, same order) on every call.

**Validates: Requirements 4.3**

### Property 12: Every new remediation satisfies the Fix Property

For any Finding of category LOOSE_EQUALITY, EMPTY_CATCH, or VAR_DECLARATION with a non-null remediation plan, applying its splices to the source and re-parsing the result yields zero syntax errors.

**Validates: Requirements 4.4, 5.2**

### Property 13: Every new remediation satisfies the Preservation Property

For any Finding of category LOOSE_EQUALITY, EMPTY_CATCH, or VAR_DECLARATION with a non-null remediation plan, applying its splices and then rolling back using the returned `RollbackRecord` restores the source to the original text byte-for-byte.

**Validates: Requirements 4.4, 5.3**

### Property 14: Every new remediation removes its own Finding on re-analysis

For any Finding of category LOOSE_EQUALITY, EMPTY_CATCH, or VAR_DECLARATION with a non-null remediation plan, applying its splices and re-running `runSecurityScan` on the mutated source no longer reports that specific finding (by category and target function).

**Validates: Requirements 5.1**

### Property 15: Finding-category-to-Monster mapping is total and stable

For any Finding whose category is LOOSE_EQUALITY, EMPTY_CATCH, or VAR_DECLARATION, the NECRO adapter's entity-type mapping returns, respectively, the Mimic, Silent Wraith, or Hoisted Revenant entity type, and this mapping is the same for every finding of that category regardless of severity or description.

**Validates: Requirements 7.1, 7.2, 7.3**

### Property 16: Unknown CLI abbreviation error always lists every valid abbreviation

For any string that is not one of `loose-eq`, `empty-catch`, or `var` (nor an existing valid selector), the CLI's rule-selection error message contains all of the currently valid abbreviations.

**Validates: Requirements 9.4**

### Property 17: Var referenced outside its declaring block yields no Finding

For any generated function that declares a name with `var` inside an inner block (`if`, `else`, `for`, `while`, `try`, `catch`, `switch` case or bare block) and then references that same name at least once outside that block but inside the same Function_Scope, `runSecurityScan` produces no VAR_DECLARATION Finding for that declaration and does not throw. For any such function that also contains other independently safe `var` declarations (unique names, only referenced inside their own declaring block or after their declaration), exactly those other declarations still produce a Finding.

**Validates: Requirements 3.8, 3.10, 5.6**

### Property 18: Name declared with var more than once yields no Finding

For any generated function in which a name is declared with `var` two or more times in the same Function_Scope (at function level, in nested blocks, or in a `for`/`for-in`/`for-of` head), `runSecurityScan` produces no VAR_DECLARATION Finding for any declaration of that name and does not throw. For any such function that also contains other independently safe `var` declarations, exactly those other declarations still produce a Finding.

**Validates: Requirements 3.9, 3.10, 5.7**

## Testing Strategy (continued)

**Dual testing approach**: unit/example tests above pin concrete tricky fixtures and fixed lookup tables (loop-adjacency edge case, missing binding, destructuring, use-before-declaration, sample-repo content, monster/label/CLI tables); property tests above exercise the universal detection, remediation, determinism, and round-trip guarantees across generated inputs, each run with a minimum of 100 iterations via `fast-check`, tagged `Feature: more-spells, Property {n}: {title}` (Properties 17 and 18 live in `var-declaration.pbt.test.ts`; their generators draw identifier names from a small pool so collisions and cross-block references occur often, and every property and example test listed in this document is required, none optional, per Requirement 5.10) and referencing the design property it implements, matching the existing convention in `tests/pbt/remediation.pbt.test.ts`.
